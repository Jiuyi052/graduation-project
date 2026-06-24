# -*- coding: utf-8 -*-
"""
智能农情监控与预警系统 - Flask 后端主程序
基于 Flask + MySQL + Session + RBAC 的全栈后端服务
"""

import os
import sys
import json
import time
import random
import math
import threading
from datetime import datetime, timedelta

from flask import Flask, request, jsonify, session, redirect
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

# 确保 backend 目录可导入 config
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config

app = Flask(__name__)
app.config['SECRET_KEY'] = config.SECRET_KEY
app.config['SESSION_TYPE'] = config.SESSION_TYPE
app.config['SESSION_PERMANENT'] = config.SESSION_PERMANENT
app.config['SESSION_USE_SIGNER'] = config.SESSION_USE_SIGNER

# 尝试加载 Flask-Session（可选）
try:
    from flask_session import Session
    Session(app)
except ImportError:
    pass

CORS(app, supports_credentials=True, origins=['http://localhost:*', 'http://127.0.0.1:*', 'null'])

# ============================================================
# 数据库连接（pymysql + 内存模拟 fallback）
# ============================================================
db_available = False
db_conn = None

try:
    import pymysql
    db_conn = pymysql.connect(
        host=config.DB_HOST,
        port=config.DB_PORT,
        user=config.DB_USER,
        password=config.DB_PASSWORD,
        database=config.DB_NAME,
        charset='utf8mb4',
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=True
    )
    db_available = True
    print(f"[DB] MySQL 连接成功: {config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}")
except Exception as e:
    print(f"[DB] MySQL 连接失败，将使用内存模拟模式运行: {e}")

def get_db():
    """获取数据库连接，自动重连"""
    global db_conn, db_available
    if not db_available:
        return None
    try:
        db_conn.ping(reconnect=True)
        return db_conn
    except Exception:
        try:
            db_conn = pymysql.connect(
                host=config.DB_HOST,
                port=config.DB_PORT,
                user=config.DB_USER,
                password=config.DB_PASSWORD,
                database=config.DB_NAME,
                charset='utf8mb4',
                cursorclass=pymysql.cursors.DictCursor,
                autocommit=True
            )
            db_available = True
            return db_conn
        except Exception:
            db_available = False
            return None

def db_execute(sql, params=None, fetch=True):
    """执行 SQL，返回结果列表或 None"""
    db = get_db()
    if db is None:
        return None
    try:
        with db.cursor() as cursor:
            cursor.execute(sql, params or ())
            if fetch:
                return cursor.fetchall()
            return None
    except Exception as e:
        print(f"[DB Error] {e}")
        return None

# 启动时自动建表
def init_db_tables():
    db = get_db()
    if db is None:
        return
    tables_sql = [
        """CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('admin','operator','viewer') NOT NULL DEFAULT 'viewer',
            display_name VARCHAR(100) DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP NULL,
            is_active TINYINT(1) DEFAULT 1,
            INDEX idx_username (username),
            INDEX idx_role (role)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci""",
        """CREATE TABLE IF NOT EXISTS sensor_metadata (
            id INT AUTO_INCREMENT PRIMARY KEY,
            sensor_code VARCHAR(50) NOT NULL UNIQUE,
            sensor_name VARCHAR(100) NOT NULL,
            sensor_type VARCHAR(50) NOT NULL,
            unit VARCHAR(20) NOT NULL,
            suite VARCHAR(50) NOT NULL,
            category ENUM('sensor','actuator') NOT NULL DEFAULT 'sensor',
            min_value DOUBLE DEFAULT NULL,
            max_value DOUBLE DEFAULT NULL,
            default_low_threshold DOUBLE DEFAULT NULL,
            default_high_threshold DOUBLE DEFAULT NULL,
            is_active TINYINT(1) DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_suite (suite),
            INDEX idx_type (sensor_type)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci""",
        """CREATE TABLE IF NOT EXISTS sensor_data (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            sensor_code VARCHAR(50) NOT NULL,
            value DOUBLE NOT NULL,
            recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_sensor_time (sensor_code, recorded_at),
            INDEX idx_recorded_at (recorded_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"""
    ]
    for sql in tables_sql:
        try:
            with db.cursor() as cursor:
                cursor.execute(sql)
            print("[DB] 表创建/确认成功")
        except Exception as e:
            print(f"[DB] 建表警告: {e}")

    # 插入默认管理员
    admin_hash = generate_password_hash('admin123')
    op_hash = generate_password_hash('operator123')
    viewer_hash = generate_password_hash('viewer123')
    try:
        with db.cursor() as cursor:
            cursor.execute("SELECT id FROM users WHERE username='admin'")
            if not cursor.fetchone():
                cursor.execute(
                    "INSERT INTO users (username, password_hash, role, display_name) VALUES (%s,%s,%s,%s)",
                    ('admin', admin_hash, 'admin', '系统管理员')
                )
                cursor.execute(
                    "INSERT INTO users (username, password_hash, role, display_name) VALUES (%s,%s,%s,%s)",
                    ('operator', op_hash, 'operator', '操作员')
                )
                cursor.execute(
                    "INSERT INTO users (username, password_hash, role, display_name) VALUES (%s,%s,%s,%s)",
                    ('viewer', viewer_hash, 'viewer', '观察者')
                )
                print("[DB] 默认用户已创建")
    except Exception as e:
        print(f"[DB] 插入默认用户警告: {e}")

    # 插入传感器元数据
    sensors = [
        ('weather_temp', '气象温度', 'temperature', '°C', 'weather', 'sensor', -20, 80, -20, 50),
        ('weather_hum', '气象湿度', 'humidity', '%', 'weather', 'sensor', 0, 100, 0, 100),
        ('weather_rain', '雨量', 'rainfall', 'mm', 'weather', 'sensor', 0, 100, None, None),
        ('weather_wind_dir', '风向', 'wind_direction', '°', 'weather', 'sensor', 0, 360, None, None),
        ('weather_wind_speed', '风速', 'wind_speed', 'm/s', 'weather', 'sensor', 0, 50, 0, 30),
        ('weather_light', '气象光照度', 'light', 'lx', 'weather', 'sensor', 0, 5000, 0, 5000),
        ('weather_pressure', '大气压力', 'pressure', 'hPa', 'weather', 'sensor', 0, 3000, 900, 1100),
        ('gh1_light', '大棚光照度', 'light', 'lx', 'greenhouse1', 'sensor', 0, 5000, 0, 2000),
        ('gh1_motor', '遮阳电机', 'actuator', '', 'greenhouse1', 'actuator', 0, 1, None, None),
        ('gh1_led', '补光灯', 'actuator', '', 'greenhouse1', 'actuator', 0, 1, None, None),
        ('gh2_soil_temp', '土壤温度', 'soil_temperature', '°C', 'greenhouse2', 'sensor', 0, 100, 0, 40),
        ('gh2_soil_hum', '土壤湿度', 'soil_humidity', '%', 'greenhouse2', 'sensor', 0, 100, 20, 80),
        ('gh2_pump', '水泵', 'actuator', '', 'greenhouse2', 'actuator', 0, 1, None, None),
    ]
    try:
        with db.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) as cnt FROM sensor_metadata")
            row = cursor.fetchone()
            if row and row['cnt'] == 0:
                for s in sensors:
                    cursor.execute(
                        """INSERT INTO sensor_metadata 
                        (sensor_code, sensor_name, sensor_type, unit, suite, category, 
                         min_value, max_value, default_low_threshold, default_high_threshold)
                        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""", s
                    )
                print("[DB] 传感器元数据已插入")
    except Exception as e:
        print(f"[DB] 插入传感器元数据警告: {e}")

if db_available:
    init_db_tables()

# ============================================================
# 内存模拟数据（MySQL 不可用时的 fallback）
# ============================================================
_memory_sensor_data = []          # [{sensor_code, value, recorded_at}]
_memory_thresholds = {}           # {sensor_code: {low, high}}
_memory_users = {
    'admin': {'password_hash': generate_password_hash('admin123'), 'role': 'admin', 'display_name': '系统管理员'},
    'operator': {'password_hash': generate_password_hash('operator123'), 'role': 'operator', 'display_name': '操作员'},
    'viewer': {'password_hash': generate_password_hash('viewer123'), 'role': 'viewer', 'display_name': '观察者'},
}

_memory_sensors = [
    {'sensor_code': 'weather_temp', 'sensor_name': '气象温度', 'sensor_type': 'temperature', 'unit': '°C', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_hum', 'sensor_name': '气象湿度', 'sensor_type': 'humidity', 'unit': '%', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_rain', 'sensor_name': '雨量', 'sensor_type': 'rainfall', 'unit': 'mm', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_wind_dir', 'sensor_name': '风向', 'sensor_type': 'wind_direction', 'unit': '°', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_wind_speed', 'sensor_name': '风速', 'sensor_type': 'wind_speed', 'unit': 'm/s', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_light', 'sensor_name': '气象光照度', 'sensor_type': 'light', 'unit': 'lx', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'weather_pressure', 'sensor_name': '大气压力', 'sensor_type': 'pressure', 'unit': 'hPa', 'suite': 'weather', 'category': 'sensor'},
    {'sensor_code': 'gh1_light', 'sensor_name': '大棚光照度', 'sensor_type': 'light', 'unit': 'lx', 'suite': 'greenhouse1', 'category': 'sensor'},
    {'sensor_code': 'gh1_motor', 'sensor_name': '遮阳电机', 'sensor_type': 'actuator', 'unit': '', 'suite': 'greenhouse1', 'category': 'actuator'},
    {'sensor_code': 'gh1_led', 'sensor_name': '补光灯', 'sensor_type': 'actuator', 'unit': '', 'suite': 'greenhouse1', 'category': 'actuator'},
    {'sensor_code': 'gh2_soil_temp', 'sensor_name': '土壤温度', 'sensor_type': 'soil_temperature', 'unit': '°C', 'suite': 'greenhouse2', 'category': 'sensor'},
    {'sensor_code': 'gh2_soil_hum', 'sensor_name': '土壤湿度', 'sensor_type': 'soil_humidity', 'unit': '%', 'suite': 'greenhouse2', 'category': 'sensor'},
    {'sensor_code': 'gh2_pump', 'sensor_name': '水泵', 'sensor_type': 'actuator', 'unit': '', 'suite': 'greenhouse2', 'category': 'actuator'},
]

# ============================================================
# 模拟数据生成器
# ============================================================
_sim_base = {
    'weather_temp': 25.0, 'weather_hum': 65.0, 'weather_rain': 0.0,
    'weather_wind_dir': 180.0, 'weather_wind_speed': 3.0,
    'weather_light': 2500.0, 'weather_pressure': 1013.0,
    'gh1_light': 1800.0, 'gh1_motor': 0.0, 'gh1_led': 0.0,
    'gh2_soil_temp': 22.0, 'gh2_soil_hum': 55.0, 'gh2_pump': 0.0,
}
_sim_variance = {
    'weather_temp': 3.0, 'weather_hum': 10.0, 'weather_rain': 2.0,
    'weather_wind_dir': 45.0, 'weather_wind_speed': 2.0,
    'weather_light': 800.0, 'weather_pressure': 15.0,
    'gh1_light': 600.0, 'gh2_soil_temp': 3.0, 'gh2_soil_hum': 8.0,
}

def generate_sim_value(sensor_code):
    """生成带随机波动的模拟数值"""
    base = _sim_base.get(sensor_code)
    if base is None:
        return round(random.uniform(0, 100), 2)
    variance = _sim_variance.get(sensor_code, base * 0.1)
    if sensor_code == 'weather_wind_dir':
        val = base + random.uniform(-variance, variance)
        val = val % 360
        return round(val, 1)
    if sensor_code == 'weather_rain':
        val = max(0, base + random.uniform(-variance, variance))
        return round(val, 2)
    val = base + random.uniform(-variance, variance)
    return round(val, 2)

def generate_all_sim_data():
    """生成所有传感器当前模拟值"""
    data = {}
    ts = datetime.now()
    for s in _memory_sensors:
        if s['category'] == 'sensor':
            data[s['sensor_code']] = {
                'value': generate_sim_value(s['sensor_code']),
                'recorded_at': ts.strftime('%Y-%m-%d %H:%M:%S'),
                'sensor_name': s['sensor_name'],
                'unit': s['unit'],
                'suite': s['suite'],
            }
        else:
            data[s['sensor_code']] = {
                'value': round(random.uniform(0, 1)),
                'recorded_at': ts.strftime('%Y-%m-%d %H:%M:%S'),
                'sensor_name': s['sensor_name'],
                'unit': s['unit'],
                'suite': s['suite'],
            }
    return data

# 最新模拟数据缓存
_latest_sim_data = {}

def store_sim_data_to_db(sensor_code, value):
    """将模拟数据存入DB或内存"""
    ts = datetime.now()
    if db_available:
        db_execute(
            "INSERT INTO sensor_data (sensor_code, value, recorded_at) VALUES (%s,%s,%s)",
            (sensor_code, value, ts),
            fetch=False
        )
    else:
        _memory_sensor_data.append({
            'sensor_code': sensor_code,
            'value': value,
            'recorded_at': ts.strftime('%Y-%m-%d %H:%M:%S')
        })
        # 只保留最近10000条内存数据
        if len(_memory_sensor_data) > 10000:
            _memory_sensor_data.pop(0)

def sim_loop():
    """后台线程：每3秒生成模拟数据并存储"""
    global _latest_sim_data
    while True:
        _latest_sim_data = generate_all_sim_data()
        for code, info in _latest_sim_data.items():
            store_sim_data_to_db(code, info['value'])
        time.sleep(3)

sim_thread = threading.Thread(target=sim_loop, daemon=True)
sim_thread.start()

# ============================================================
# 鉴权装饰器
# ============================================================
def login_required(f):
    """要求登录"""
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': '请先登录'}), 401
        return f(*args, **kwargs)
    return decorated

def role_required(*roles):
    """要求特定角色"""
    def decorator(f):
        from functools import wraps
        @wraps(f)
        def decorated(*args, **kwargs):
            if 'user_id' not in session:
                return jsonify({'success': False, 'message': '请先登录'}), 401
            if session.get('role') not in roles:
                return jsonify({'success': False, 'message': '权限不足'}), 403
            return f(*args, **kwargs)
        return decorated
    return decorator

# ============================================================
# RESTful API
# ============================================================

# ---------- 认证 ----------
@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json(silent=True) or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'success': False, 'message': '用户名和密码不能为空'}), 400

    if db_available:
        user = db_execute(
            "SELECT id, username, password_hash, role, display_name, is_active FROM users WHERE username=%s",
            (username,)
        )
        if user and len(user) > 0:
            user = user[0]
            if not user.get('is_active'):
                return jsonify({'success': False, 'message': '账号已被禁用'}), 403
            if check_password_hash(user['password_hash'], password):
                session['user_id'] = user['id']
                session['username'] = user['username']
                session['role'] = user['role']
                session['display_name'] = user.get('display_name', user['username'])
                db_execute(
                    "UPDATE users SET last_login=NOW() WHERE id=%s", (user['id'],), fetch=False
                )
                return jsonify({
                    'success': True,
                    'message': '登录成功',
                    'user': {
                        'username': user['username'],
                        'role': user['role'],
                        'display_name': user.get('display_name', user['username'])
                    }
                })
    else:
        # 内存模式
        mem_user = _memory_users.get(username)
        if mem_user and check_password_hash(mem_user['password_hash'], password):
            session['user_id'] = username
            session['username'] = username
            session['role'] = mem_user['role']
            session['display_name'] = mem_user.get('display_name', username)
            return jsonify({
                'success': True,
                'message': '登录成功（内存模式）',
                'user': {
                    'username': username,
                    'role': mem_user['role'],
                    'display_name': mem_user.get('display_name', username)
                }
            })

    return jsonify({'success': False, 'message': '用户名或密码错误'}), 401

@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({'success': True, 'message': '已登出'})

@app.route('/api/session', methods=['GET'])
def api_session():
    """获取当前会话信息"""
    if 'user_id' in session:
        return jsonify({
            'success': True,
            'logged_in': True,
            'user': {
                'username': session.get('username'),
                'role': session.get('role'),
                'display_name': session.get('display_name'),
            }
        })
    return jsonify({'success': True, 'logged_in': False})

# ---------- 传感器列表 ----------
@app.route('/api/sensors', methods=['GET'])
def api_sensors():
    if db_available:
        rows = db_execute("SELECT * FROM sensor_metadata WHERE is_active=1 ORDER BY suite, id")
        return jsonify({'success': True, 'sensors': rows or []})
    return jsonify({'success': True, 'sensors': _memory_sensors})

# ---------- 实时数据 ----------
@app.route('/api/sensors/realtime', methods=['GET'])
def api_sensors_realtime():
    """返回所有传感器最新实时数据"""
    global _latest_sim_data
    if not _latest_sim_data:
        _latest_sim_data = generate_all_sim_data()

    # 补充执行器实时状态
    result = dict(_latest_sim_data)
    # 执行器状态（从最近内存数据获取）
    if db_available:
        actuator_rows = db_execute(
            """SELECT t1.sensor_code, t1.value, t1.recorded_at 
               FROM sensor_data t1 
               INNER JOIN (
                   SELECT sensor_code, MAX(recorded_at) as max_ts 
                   FROM sensor_data 
                   WHERE sensor_code IN ('gh1_motor','gh1_led','gh2_pump') 
                   GROUP BY sensor_code
               ) t2 ON t1.sensor_code = t2.sensor_code AND t1.recorded_at = t2.max_ts"""
        )
        if actuator_rows:
            for row in actuator_rows:
                sc = row['sensor_code']
                if sc not in result:
                    result[sc] = {}
                result[sc]['value'] = row['value']
                if isinstance(row['recorded_at'], datetime):
                    result[sc]['recorded_at'] = row['recorded_at'].strftime('%Y-%m-%d %H:%M:%S')
    else:
        for code in ['gh1_motor', 'gh1_led', 'gh2_pump']:
            if code not in result:
                result[code] = {
                    'value': round(random.uniform(0, 1)),
                    'recorded_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                    'sensor_name': _memory_sensor_name(code),
                    'unit': '',
                    'suite': 'greenhouse1' if code.startswith('gh1') else 'greenhouse2',
                }

    return jsonify({'success': True, 'data': result, 'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')})

def _memory_sensor_name(code):
    for s in _memory_sensors:
        if s['sensor_code'] == code:
            return s['sensor_name']
    return code

# ---------- 历史查询 ----------
@app.route('/api/sensors/<sensor_id>/history', methods=['GET'])
def api_sensor_history(sensor_id):
    """按时间范围查询历史数据，range: 1h|6h|12h|1d|7d|1m"""
    range_map = {
        '1h': timedelta(hours=1),
        '6h': timedelta(hours=6),
        '12h': timedelta(hours=12),
        '1d': timedelta(days=1),
        '7d': timedelta(days=7),
        '1m': timedelta(days=30),
    }
    time_range = request.args.get('range', '1h')
    delta = range_map.get(time_range, timedelta(hours=1))
    since = datetime.now() - delta

    if db_available:
        rows = db_execute(
            "SELECT value, recorded_at FROM sensor_data WHERE sensor_code=%s AND recorded_at>=%s ORDER BY recorded_at ASC LIMIT 5000",
            (sensor_id, since)
        )
        if rows is not None:
            data = []
            for row in rows:
                ts = row['recorded_at']
                if isinstance(ts, datetime):
                    ts = ts.strftime('%Y-%m-%d %H:%M:%S')
                data.append({'value': row['value'], 'recorded_at': str(ts)})
            return jsonify({'success': True, 'sensor_code': sensor_id, 'range': time_range, 'data': data, 'count': len(data)})
        return jsonify({'success': False, 'message': '数据库查询失败'}), 500

    # 内存模式
    data = []
    since_str = since.strftime('%Y-%m-%d %H:%M:%S')
    for entry in _memory_sensor_data:
        if entry['sensor_code'] == sensor_id and entry['recorded_at'] >= since_str:
            data.append({'value': entry['value'], 'recorded_at': entry['recorded_at']})
    return jsonify({'success': True, 'sensor_code': sensor_id, 'range': time_range, 'data': data, 'count': len(data)})

# ---------- 阈值管理 ----------
@app.route('/api/threshold', methods=['GET'])
def api_get_thresholds():
    if db_available:
        rows = db_execute("SELECT sensor_code, default_low_threshold, default_high_threshold FROM sensor_metadata WHERE is_active=1")
        if rows is not None:
            result = {}
            for row in rows:
                if row['default_low_threshold'] is not None or row['default_high_threshold'] is not None:
                    result[row['sensor_code']] = {
                        'low': row['default_low_threshold'],
                        'high': row['default_high_threshold']
                    }
            return jsonify({'success': True, 'thresholds': result})
    return jsonify({'success': True, 'thresholds': _memory_thresholds})

@app.route('/api/threshold', methods=['POST'])
@role_required('admin', 'operator')
def api_save_threshold():
    data = request.get_json(silent=True) or {}
    sensor_code = data.get('sensor_code', '').strip()
    low = data.get('low')
    high = data.get('high')

    if not sensor_code:
        return jsonify({'success': False, 'message': '缺少 sensor_code'}), 400

    if db_available:
        db_execute(
            "UPDATE sensor_metadata SET default_low_threshold=%s, default_high_threshold=%s WHERE sensor_code=%s",
            (low, high, sensor_code),
            fetch=False
        )
    else:
        _memory_thresholds[sensor_code] = {'low': low, 'high': high}

    return jsonify({'success': True, 'message': '阈值保存成功', 'sensor_code': sensor_code, 'low': low, 'high': high})

# ---------- 仪表盘聚合数据 ----------
@app.route('/api/dashboard', methods=['GET'])
def api_dashboard():
    """仪表盘：各套件关键指标聚合"""
    global _latest_sim_data
    if not _latest_sim_data:
        _latest_sim_data = generate_all_sim_data()

    suite_weather = {}
    suite_gh1 = {}
    suite_gh2 = {}

    for code, info in _latest_sim_data.items():
        if info.get('suite') == 'weather':
            suite_weather[code] = info
        elif info.get('suite') == 'greenhouse1':
            suite_gh1[code] = info
        elif info.get('suite') == 'greenhouse2':
            suite_gh2[code] = info

    # 在线传感器统计
    online_count = len([v for v in _latest_sim_data.values() if v.get('value') is not None])

    return jsonify({
        'success': True,
        'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'summary': {
            'total_sensors': len(_latest_sim_data),
            'online_sensors': online_count,
        },
        'suites': {
            'weather': suite_weather,
            'greenhouse1': suite_gh1,
            'greenhouse2': suite_gh2,
        }
    })

# ---------- 健康检查 ----------
@app.route('/api/health', methods=['GET'])
def api_health():
    return jsonify({
        'success': True,
        'status': 'running',
        'db_mode': 'mysql' if db_available else 'memory',
        'uptime_seconds': round(time.time() - _start_time, 2),
        'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    })

_start_time = time.time()

# ============================================================
# 启动
# ============================================================
if __name__ == '__main__':
    print("=" * 60)
    print("  智能农情监控与预警系统 - 后端服务")
    print(f"  数据库模式: {'MySQL' if db_available else '内存模拟'}")
    print(f"  默认管理员: admin / admin123")
    print("=" * 60)
    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True)
