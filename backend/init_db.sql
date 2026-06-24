-- ============================================
-- 智能农情监控与预警系统 - 数据库初始化脚本
-- 3张核心表：users、sensor_metadata、sensor_data
-- ============================================

CREATE DATABASE IF NOT EXISTS smart_agriculture
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE smart_agriculture;

-- ============================================
-- 表1：users - 用户与RBAC权限控制
-- 角色：admin（管理员）、operator（操作员）、viewer（观察者）
-- ============================================
DROP TABLE IF EXISTS users;
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'operator', 'viewer') NOT NULL DEFAULT 'viewer',
    display_name VARCHAR(100) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    is_active TINYINT(1) DEFAULT 1,
    INDEX idx_username (username),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 默认管理员：admin / admin123
-- 密码哈希使用 werkzeug.security.generate_password_hash('admin123')
INSERT INTO users (username, password_hash, role, display_name) VALUES
    ('admin', 'scrypt:32768:8:1$j8OKLr9KWjfqJ8qI$52247d84bea815b0bd2aae65dc070dbd7a5227b4ace95b6f58f0bce1b026c1c956a4b028338aeb6b69ccf3d22dc05e4ff266a38334e41d5625fe35e358cd6e3f', 'admin', '系统管理员'),
    ('operator', 'scrypt:32768:8:1$P2qXZ6vLxenUwNmk$4519f6b38fb81e07ff07a5dfb7c4281ea21a6a41303913be6db263e1e18586d01c49e8cb2a827513b01c470bcf3fd09b0b3374bdb24c8b4499641bd3196b0ee2', 'operator', '操作员'),
    ('viewer', 'scrypt:32768:8:1$MSi1pGUC4BCPS9qZ$e5cfc5ea16d5887e87c2695cef0c2bd433414b6a78c0cc1df0d06f3ad94d97691c70c74478a1eeb9ecd90a0c2b76817c31ddf1a3b5e6a4b2dde40eb4677535e4', 'viewer', '观察者');

-- ============================================
-- 表2：sensor_metadata - 传感器元数据
-- 涵盖9种传感器类型 + 3种执行器
-- ============================================
DROP TABLE IF EXISTS sensor_metadata;
CREATE TABLE sensor_metadata (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sensor_code VARCHAR(50) NOT NULL UNIQUE COMMENT '传感器唯一编码',
    sensor_name VARCHAR(100) NOT NULL COMMENT '传感器名称',
    sensor_type VARCHAR(50) NOT NULL COMMENT '类型: temperature/humidity/rainfall/wind_direction/wind_speed/light/pressure/soil_temperature/soil_humidity/actuator',
    unit VARCHAR(20) NOT NULL COMMENT '单位',
    suite VARCHAR(50) NOT NULL COMMENT '所属套件: weather/greenhouse1/greenhouse2',
    category ENUM('sensor', 'actuator') NOT NULL DEFAULT 'sensor' COMMENT '传感器/执行器',
    min_value DOUBLE DEFAULT NULL COMMENT '量程下限',
    max_value DOUBLE DEFAULT NULL COMMENT '量程上限',
    default_low_threshold DOUBLE DEFAULT NULL COMMENT '默认预警下限',
    default_high_threshold DOUBLE DEFAULT NULL COMMENT '默认预警上限',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_suite (suite),
    INDEX idx_type (sensor_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9种传感器 + 3种执行器
INSERT INTO sensor_metadata (sensor_code, sensor_name, sensor_type, unit, suite, category, min_value, max_value, default_low_threshold, default_high_threshold) VALUES
    -- 气象套件（weather）
    ('weather_temp', '气象温度', 'temperature', '°C', 'weather', 'sensor', -20, 80, -20, 50),
    ('weather_hum', '气象湿度', 'humidity', '%', 'weather', 'sensor', 0, 100, 0, 100),
    ('weather_rain', '雨量', 'rainfall', 'mm', 'weather', 'sensor', 0, 100, NULL, NULL),
    ('weather_wind_dir', '风向', 'wind_direction', '°', 'weather', 'sensor', 0, 360, NULL, NULL),
    ('weather_wind_speed', '风速', 'wind_speed', 'm/s', 'weather', 'sensor', 0, 50, 0, 30),
    ('weather_light', '气象光照度', 'light', 'lx', 'weather', 'sensor', 0, 5000, 0, 5000),
    ('weather_pressure', '大气压力', 'pressure', 'hPa', 'weather', 'sensor', 0, 3000, 900, 1100),
    -- 大棚套件1（greenhouse1）
    ('gh1_light', '大棚光照度', 'light', 'lx', 'greenhouse1', 'sensor', 0, 5000, 0, 2000),
    ('gh1_motor', '遮阳电机', 'actuator', '', 'greenhouse1', 'actuator', 0, 1, NULL, NULL),
    ('gh1_led', '补光灯', 'actuator', '', 'greenhouse1', 'actuator', 0, 1, NULL, NULL),
    -- 大棚套件2（greenhouse2）
    ('gh2_soil_temp', '土壤温度', 'soil_temperature', '°C', 'greenhouse2', 'sensor', 0, 100, 0, 40),
    ('gh2_soil_hum', '土壤湿度', 'soil_humidity', '%', 'greenhouse2', 'sensor', 0, 100, 20, 80),
    ('gh2_pump', '水泵', 'actuator', '', 'greenhouse2', 'actuator', 0, 1, NULL, NULL);

-- ============================================
-- 表3：sensor_data - 传感器历史数据（按时间范围查询聚合）
-- ============================================
DROP TABLE IF EXISTS sensor_data;
CREATE TABLE sensor_data (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sensor_code VARCHAR(50) NOT NULL COMMENT '传感器编码，外键关联 sensor_metadata.sensor_code',
    value DOUBLE NOT NULL COMMENT '传感器数值',
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '记录时间',
    INDEX idx_sensor_time (sensor_code, recorded_at),
    INDEX idx_recorded_at (recorded_at),
    FOREIGN KEY (sensor_code) REFERENCES sensor_metadata(sensor_code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
