// ================= main.js =================
// 传感器定义
var sensors = {
    weather: {
        weather: { tem: "A0", hum: "A1", rain: "A2", fx: "A3", fs: "A4", query: "{A0=?,A1=?,A2=?,A3=?,A4=?,A5=?,A6=?}" },
        pressure: { tag: "A5", query: "{A5=?}" },
        fall: { tag: "A6", query: "{A6=?}" },
        light: { tag: "A0", query: "{A0=?}" }
    },
    gh1: {
        light: { tag: "A0", query: "{A0=?}" },
        motor: { tag: "D1", query: "{D1=?}", on: "{CD1=12,OD1=4,D1=?}", off: "{OD1=12,D1=?}" },
        led: { tag: "D1", query: "{D1=?}", on: "{OD1=1,D1=?}", off: "{CD1=1,D1=?}" }
    },
    gh2: {
        soil: { tem: "A1", hum: "A0", query_tem: "{A1=?}", query_hum: "{A0=?}", all: "{A0=?,A1=?}" },
        pump: { tag: "D1", query: "{D1=?}", on: "{OD1=2,D1=?}", off: "{CD1=2,D1=?}" }
    }
};

// ================= 图表绘制函数 =================
function drawThermometer(elementId, unit, color, min, max, value) {
    new FusionCharts({
        type: 'thermometer',
        renderAt: elementId,
        width: '100%',
        height: '100%',
        dataFormat: 'json',
        dataSource: {
            chart: {
                upperLimit: max,
                lowerLimit: min,
                numberSuffix: unit,
                decimals: '1',
                showhovereffect: '1',
                // 美化配置
                bgColor: '#ffffff',               // 白色背景
                bgAlpha: '100',
                showBorder: '0',
                borderThickness: '0',
                chartTopMargin: '15',
                chartBottomMargin: '15',
                // 温度计样式
                gaugeFillColor: color,             // 原传入颜色
                gaugeBorderColor: '#d3d3d3',       // 灰色边框
                gaugeBorderThickness: '1',
                gaugeBorderAlpha: '100',
                // 刻度样式
                tickMarkColor: '#999999',
                tickValueColor: '#666666',
                tickValueFont: 'Arial',
                tickValueFontSize: '12',
                // 显示值样式
                valueFontColor: '#333333',
                valueFontSize: '16',
                valueFontBold: '1',
                // 阴影效果
                showShadow: '1',
                shadowColor: '#cccccc',
                shadowAlpha: '50',
                shadowX: '2',
                shadowY: '2'
            },
            value: value || 0
        }
    }).render();
}

// 新增：美观的 ECharts 表盘（替换原 drawDial）
function drawEchartsDial(elementId, unit, min, max, goodMax, mediumMax, value) {
    var dom = document.getElementById(elementId);
    if (!dom) return;
    var myChart = echarts.init(dom);
    var option = {
        series: [{
            type: 'gauge',
            center: ['50%', '50%'],
            radius: '90%',
            startAngle: 210,
            endAngle: -30,
            min: min,
            max: max,
            splitNumber: 5,
            progress: {
                show: true,
                width: 22,
                roundCap: true,
                itemStyle: {
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 1, y2: 0,
                        colorStops: [
                            { offset: 0, color: '#80e3c8' },
                            { offset: (goodMax - min) / (max - min), color: '#80e3c8' },
                            { offset: (mediumMax - min) / (max - min), color: '#86c4df' },
                            { offset: 1, color: '#ffb9a4' }
                        ]
                    }
                }
            },
            axisLine: {
                lineStyle: {
                    width: 22,
                    color: [
                        [(goodMax - min) / (max - min), '#80e3c8'],
                        [(mediumMax - min) / (max - min), '#86c4df'],
                        [1, '#ffb9a4']
                    ],
                    shadowBlur: 5,
                    shadowColor: '#aaa',
                    shadowOffsetX: 1,
                    shadowOffsetY: 1
                }
            },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            pointer: {
                show: true,
                length: '70%',
                width: 4,
                itemStyle: { color: '#333' }
            },
            detail: {
                offsetCenter: [0, 20],
                valueAnimation: true,
                fontSize: 18,
                fontWeight: 'bold',
                color: '#2e7d32',
                formatter: '{value} ' + unit
            },
            data: [{ value: value || 0 }]
        }]
    };
    myChart.setOption(option);
}

function drawWindDir(elementId, value) {
    var dom = document.getElementById(elementId);
    if (!dom) return;
    var myChart = echarts.init(dom);
    var option = {
        backgroundColor: '#ffffff',
        tooltip: { formatter: "{a} <br/>{b} : {c}°" },
        series: [{
            name: '风向',
            type: 'gauge',
            center: ['50%', '50%'],
            radius: '80%',
            startAngle: 90,
            endAngle: -270,
            min: 0,
            max: 360,
            splitNumber: 16,
            axisLine: {
                lineStyle: {
                    color: [
                        [0.125, '#a5d6a5'],
                        [0.375, '#ffb74d'],
                        [0.625, '#64b5f6'],
                        [0.875, '#ef5350'],
                        [1, '#a5d6a5']
                    ],
                    width: 16,
                    shadowBlur: 5,
                    shadowColor: '#ccc'
                }
            },
            axisLabel: {
                fontSize: 12,
                fontWeight: 'bold',
                color: '#555',
                formatter: function(v) {
                    switch (v) {
                        case 0: return '北';
                        case 90: return '东';
                        case 180: return '南';
                        case 270: return '西';
                        default: return '';
                    }
                }
            },
            splitLine: {
                show: true,
                length: 14,
                lineStyle: { color: '#ccc', width: 2 }
            },
            pointer: {
                length: '70%',
                width: 6,
                color: '#2e7d32'
            },
            title: {
                show: true,
                offsetCenter: ['-35%', '110%'],
                fontSize: 14,
                color: '#2e7d32',
                fontWeight: 'bold'
            },
            detail: {
                show: true,
                offsetCenter: ['35%', '110%'],
                fontSize: 14,
                fontWeight: 'bold',
                color: '#2e7d32',
                formatter: '{value}°'
            },
            data: [{ value: value || 0, name: '风向' }]
        }]
    };

    var data = option.series[0].data[0];
    if (value !== undefined) data.value = value;
    var v = data.value;
    if (v <= 12.5 || v > 337.5) data.name = '北风';
    else if (v > 12.5 && v <= 67.5) data.name = '东北风';
    else if (v > 67.5 && v <= 112.5) data.name = '东风';
    else if (v > 112.5 && v <= 157.5) data.name = '东南风';
    else if (v > 157.5 && v <= 202.5) data.name = '南风';
    else if (v > 202.5 && v <= 247.5) data.name = '西南风';
    else if (v > 247.5 && v <= 292.5) data.name = '西风';
    else if (v > 292.5 && v <= 337.5) data.name = '西北风';
    else data.name = '风向';

    myChart.setOption(option);
}

function drawLineChart(containerId, data, title, unit) {
    Highcharts.chart(containerId, {
        title: { text: title, style: { color: '#2e7d32', fontWeight: 'bold' } },
        xAxis: {
            type: 'datetime',
            lineColor: '#ccc',
            tickColor: '#ccc',
            labels: { style: { color: '#666', fontSize: '11px' } }
        },
        yAxis: {
            title: { text: unit, style: { color: '#2e7d32' } },
            gridLineColor: '#e0e0e0',
            lineColor: '#ccc',
            tickColor: '#ccc',
            labels: { style: { color: '#666' } }
        },
        series: [{
            name: title,
            data: data,
            color: '#2e7d32',
            lineWidth: 2,
            marker: {
                enabled: true,
                radius: 3,
                fillColor: '#ffffff',
                lineColor: '#2e7d32',
                lineWidth: 2
            },
            states: { hover: { lineWidth: 3 } },
            tooltip: { valueSuffix: ' ' + unit }
        }],
        legend: { enabled: false },
        credits: { enabled: false },
        chart: {
            backgroundColor: '#ffffff',
            borderRadius: 8,
            shadow: true,
            spacing: [10, 10, 10, 10]
        }
    });
}

// ================= 消息提示 =================
var message_timer = null;
function message_show(t) {
    if (message_timer) clearTimeout(message_timer);
    message_timer = setTimeout(function() { $("#toast").hide(); }, 3000);
    $("#toast_txt").text(t); $("#toast").show();
}

// ================= 全局配置管理  =================
var defaultConfig = {
    ID: '1234567890',
    KEY: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    server: 'api.zhiyun360.com',
    weather: { tempHumMAC: '00:00:00:00:00:00:00:00', lightMAC: '00:00:00:00:00:00:00:00' },
    gh1: { lightMAC: '00:00:00:00:00:00:00:00', stepMotorMAC: '00:00:00:00:00:00:00:00', rgbLedMAC: '00:00:00:00:00:00:00:00' },
    gh2: { soilMAC: '00:00:00:00:00:00:00:00', pumpMAC: '00:00:00:00:00:00:00:00' }
};

function getCommonConfig() {
    var cfg = localStorage.getItem('commonConfig');
    return cfg ? JSON.parse(cfg) : defaultConfig;
}
function saveCommonConfig(cfg) {
    localStorage.setItem('commonConfig', JSON.stringify(cfg));
}
function loadConfigToForm() {
    var cfg = getCommonConfig();
    $('#config_id').val(cfg.ID);
    $('#config_key').val(cfg.KEY);
    $('#config_server').val(cfg.server);
    $('#config_weather_tempHumMAC').val(cfg.weather.tempHumMAC);
    $('#config_weather_lightMAC').val(cfg.weather.lightMAC);
    $('#config_gh1_lightMAC').val(cfg.gh1.lightMAC);
    $('#config_gh1_stepMotorMAC').val(cfg.gh1.stepMotorMAC);
    $('#config_gh1_rgbLedMAC').val(cfg.gh1.rgbLedMAC);
    $('#config_gh2_soilMAC').val(cfg.gh2.soilMAC);
    $('#config_gh2_pumpMAC').val(cfg.gh2.pumpMAC);
}
$('#saveConfigBtn').click(function() {
    var newConfig = {
        ID: $('#config_id').val(),
        KEY: $('#config_key').val(),
        server: $('#config_server').val(),
        weather: {
            tempHumMAC: $('#config_weather_tempHumMAC').val(),
            lightMAC: $('#config_weather_lightMAC').val()
        },
        gh1: {
            lightMAC: $('#config_gh1_lightMAC').val(),
            stepMotorMAC: $('#config_gh1_stepMotorMAC').val(),
            rgbLedMAC: $('#config_gh1_rgbLedMAC').val()
        },
        gh2: {
            soilMAC: $('#config_gh2_soilMAC').val(),
            pumpMAC: $('#config_gh2_pumpMAC').val()
        }
    };
    saveCommonConfig(newConfig);
    message_show('配置已保存，页面即将刷新...');
    setTimeout(function() { location.reload(); }, 1500);
});
$(function() { loadConfigToForm(); });

// ================= 阈值配置管理 =================
var defaultThreshold = {
    weather_temperature: { low: -20, high: 50 },
    weather_humidity: { low: 0, high: 100 },
    weather_windSpeed: { low: 0, high: 30 },
    weather_light: { low: 0, high: 5000 },
    weather_pressure: { low: 900, high: 1100 },
    gh1_light: { low: 0, high: 2000 },
    gh2_soilTemperature: { low: 0, high: 40 },
    gh2_soilHumidity: { low: 20, high: 80 }
};

function getThresholdConfig() {
    var th = localStorage.getItem('thresholdConfig');
    return th ? JSON.parse(th) : defaultThreshold;
}
function saveThresholdConfig(threshold) {
    localStorage.setItem('thresholdConfig', JSON.stringify(threshold));
}
function loadThresholdToForm() {
    var th = getThresholdConfig();
    $('#threshold_weather_temperature_low').val(th.weather_temperature.low);
    $('#threshold_weather_temperature_high').val(th.weather_temperature.high);
    $('#threshold_weather_humidity_low').val(th.weather_humidity.low);
    $('#threshold_weather_humidity_high').val(th.weather_humidity.high);
    $('#threshold_weather_windSpeed_low').val(th.weather_windSpeed.low);
    $('#threshold_weather_windSpeed_high').val(th.weather_windSpeed.high);
    $('#threshold_weather_light_low').val(th.weather_light.low);
    $('#threshold_weather_light_high').val(th.weather_light.high);
    $('#threshold_weather_pressure_low').val(th.weather_pressure.low);
    $('#threshold_weather_pressure_high').val(th.weather_pressure.high);
    $('#threshold_gh1_light_low').val(th.gh1_light.low);
    $('#threshold_gh1_light_high').val(th.gh1_light.high);
    $('#threshold_gh2_soilTemperature_low').val(th.gh2_soilTemperature.low);
    $('#threshold_gh2_soilTemperature_high').val(th.gh2_soilTemperature.high);
    $('#threshold_gh2_soilHumidity_low').val(th.gh2_soilHumidity.low);
    $('#threshold_gh2_soilHumidity_high').val(th.gh2_soilHumidity.high);
}
$('#saveThresholdBtn').click(function() {
    var newThreshold = {
        weather_temperature: { low: parseFloat($('#threshold_weather_temperature_low').val()), high: parseFloat($('#threshold_weather_temperature_high').val()) },
        weather_humidity: { low: parseFloat($('#threshold_weather_humidity_low').val()), high: parseFloat($('#threshold_weather_humidity_high').val()) },
        weather_windSpeed: { low: parseFloat($('#threshold_weather_windSpeed_low').val()), high: parseFloat($('#threshold_weather_windSpeed_high').val()) },
        weather_light: { low: parseFloat($('#threshold_weather_light_low').val()), high: parseFloat($('#threshold_weather_light_high').val()) },
        weather_pressure: { low: parseFloat($('#threshold_weather_pressure_low').val()), high: parseFloat($('#threshold_weather_pressure_high').val()) },
        gh1_light: { low: parseFloat($('#threshold_gh1_light_low').val()), high: parseFloat($('#threshold_gh1_light_high').val()) },
        gh2_soilTemperature: { low: parseFloat($('#threshold_gh2_soilTemperature_low').val()), high: parseFloat($('#threshold_gh2_soilTemperature_high').val()) },
        gh2_soilHumidity: { low: parseFloat($('#threshold_gh2_soilHumidity_low').val()), high: parseFloat($('#threshold_gh2_soilHumidity_high').val()) }
    };
    saveThresholdConfig(newThreshold);
    message_show('阈值配置已保存');
});

// ================= 预警面板管理 =================
var activeWarnings = {}; 
var sensorQueryMap = {
    'weather_temp':   { tab: '#query', param: 'tem', time: 'queryLast1H', chartId: 'weatherChart', title: '温度' },
    'weather_hum':    { tab: '#query', param: 'hum', time: 'queryLast1H', chartId: 'weatherChart', title: '湿度' },
    'weather_wind':   { tab: '#query', param: 'fs',  time: 'queryLast1H', chartId: 'weatherChart', title: '风速' },
    'weather_light':  { tab: '#query', param: 'light', time: 'queryLast1H', chartId: 'weatherChart', title: '光照度' },
    'weather_pressure': { tab: '#query', param: 'pressure', time: 'queryLast1H', chartId: 'weatherChart', title: '大气压力' },
    'gh1_light':      { tab: '#query', param: 'light', time: 'queryLast1H', chartId: 'gh1Chart', title: '光照度' },
    'gh2_soilTemp':   { tab: '#query', param: 'soilTem', time: 'queryLast1H', chartId: 'gh2Chart', title: '土壤温度' },
    'gh2_soilHum':    { tab: '#query', param: 'soilHum', time: 'queryLast1H', chartId: 'gh2Chart', title: '土壤湿度' }
};

function goToHistoryQuery(sensorKey, sensorName) {
    var map = sensorQueryMap[sensorKey];
    if (!map) { console.warn('未找到传感器映射:', sensorKey); return; }
    var tabTrigger = new bootstrap.Tab($('#query-tab')[0]);
    tabTrigger.show();
    if (sensorKey.startsWith('weather')) {
        $('#weatherParamSelect').val(map.param);
        $('#weatherTimeSelect').val(map.time);
        $('#weatherQueryBtn').click();
    } else if (sensorKey.startsWith('gh1')) {
        $('#gh1ParamSelect').val(map.param);
        $('#gh1TimeSelect').val(map.time);
        $('#gh1QueryBtn').click();
    } else if (sensorKey.startsWith('gh2')) {
        $('#gh2ParamSelect').val(map.param);
        $('#gh2TimeSelect').val(map.time);
        $('#gh2QueryBtn').click();
    }
}

function addWarning(sensorKey, sensorName, value, unit, low, high) {
    if (activeWarnings[sensorKey]) return; 
    var warningItem = $(`
        <div class="warning-item" data-key="${sensorKey}">
            <div class="close-item">&times;</div>
            <div class="history-link" title="查看历史数据">📈</div>
            <div class="sensor-name">⚠️ ${sensorName}</div>
            <div class="sensor-value">当前值: ${value}${unit}</div>
            <div class="sensor-range">阈值: ${low} ~ ${high} ${unit}</div>
        </div>
    `);
    warningItem.find('.close-item').click(function() { removeWarning(sensorKey); });
    warningItem.find('.history-link').click(function() { goToHistoryQuery(sensorKey, sensorName); });
    $('#warningList').append(warningItem);
    activeWarnings[sensorKey] = true;
    $('#warningPanel').show();
}

function removeWarning(key) {
    $(`.warning-item[data-key="${key}"]`).remove();
    delete activeWarnings[key];
    if ($('#warningList').children().length === 0) $('#warningPanel').hide();
}

function clearAllWarnings() {
    $('#warningList').empty();
    activeWarnings = {};
    $('#warningPanel').hide();
}

function checkWarning(sensorKey, sensorName, value, unit, low, high) {
    if (value < low || value > high) {
        addWarning(sensorKey, sensorName, value, unit, low, high);
    } else {
        removeWarning(sensorKey);
    }
}

$(function() {
    loadThresholdToForm();
    $('#closeWarningPanel').click(function() { $('#warningPanel').hide(); });
    $('#clearAllWarnings').click(function() { clearAllWarnings(); });
});

// ================= 气象套件初始化 =================
(function() {
    var cfg = getCommonConfig();
    var localData = {
        ID: cfg.ID, KEY: cfg.KEY, server: cfg.server,
        tempHumMAC: cfg.weather.tempHumMAC, lightMAC: cfg.weather.lightMAC
    };
    var rtc = null, connectFlag = 0;
    function getConnect() {
        if (rtc) rtc.disconnect();
        rtc = new WSNRTConnect(localData.ID, localData.KEY);
        rtc.setServerAddr(localData.server + ":28080");
        rtc.connect();
        rtc.onConnect = function() {
            connectFlag = 1;
            if (localData.tempHumMAC) rtc.sendMessage(localData.tempHumMAC, sensors.weather.weather.query);
            if (localData.lightMAC) rtc.sendMessage(localData.lightMAC, sensors.weather.light.query);
        };
        rtc.onConnectLost = function() {
            connectFlag = 0;
            message_show("气象套件断开");
            $('#weather .float-end').text('离线').css('color','#dc3545');
        };
        rtc.onmessageArrive = function(mac, dat) {
            if (!dat.startsWith('{') || !dat.endsWith('}')) return;
            dat = dat.slice(1, -1);
            var its = dat.split(',');
            for (var x in its) {
                var t = its[x].split('=');
                if (t.length != 2) continue;
                if (mac == localData.tempHumMAC) {
                    var tag = t[0], val = parseFloat(t[1]);
                    if (tag == sensors.weather.weather.tem) { 
                        drawThermometer('temp_weather','℃','#ff7850',-20,80,val); 
                        $('#temperStatus_weather').text('在线').css('color','#198754');
                        var th = getThresholdConfig().weather_temperature;
                        checkWarning('weather_temp', '气象温度', val, '℃', th.low, th.high);
                    }
                    else if (tag == sensors.weather.weather.hum) { 
                        drawThermometer('humi_weather','%','#27A9E3',0,100,val); 
                        $('#humidityStatus_weather').text('在线').css('color','#198754');
                        var th = getThresholdConfig().weather_humidity;
                        checkWarning('weather_hum', '气象湿度', val, '%', th.low, th.high);
                    }
                    else if (tag == sensors.weather.weather.rain) { 
                        drawThermometer('rain_weather','mm','#17b0bd',0,100,val); 
                        $('#rainStatus_weather').text('在线').css('color','#198754');
                    }
                    else if (tag == sensors.weather.weather.fx) { 
                        drawWindDir('wind_direction_weather',val); 
                        $('#directionStatue_weather').text('在线').css('color','#198754');
                    }
                    else if (tag == sensors.weather.weather.fs) { 
                        drawEchartsDial('wind_speed_weather','m/s',0,50,30,40,val); 
                        $('#speedStatus_weather').text('在线').css('color','#198754');
                        var th = getThresholdConfig().weather_windSpeed;
                        checkWarning('weather_wind', '风速', val, 'm/s', th.low, th.high);
                    }
                    else if (tag == sensors.weather.fall.tag) { 
                        $('#fallStatus_weather').text('在线').css('color','#198754'); 
                        $('#dumpStatus_weather').attr('src', val ? 'img/diedao-on.png' : 'img/diedao.png');
                    }
                    else if (tag == sensors.weather.pressure.tag) { 
                        drawEchartsDial('pressure_weather','hPa',0,3000,1000,2000,val); 
                        $('#pressureStatus_weather').text('在线').css('color','#198754');
                        var th = getThresholdConfig().weather_pressure;
                        checkWarning('weather_pressure', '大气压力', val, 'hPa', th.low, th.high);
                    }
                }
                if (mac == localData.lightMAC && t[0] == sensors.weather.light.tag) {
                    var val = parseFloat(t[1]);
                    drawEchartsDial('illum_weather','lx',0,5000,3500,4500,val);
                    $('#lightStatus_weather').text('在线').css('color','#198754');
                    var th = getThresholdConfig().weather_light;
                    checkWarning('weather_light', '光照度', val, 'lx', th.low, th.high);
                }
            }
        };
    }
    getConnect();
    drawThermometer('temp_weather','℃','#ff7850',-20,80,0);
    drawThermometer('humi_weather','%','#27A9E3',0,100,0);
    drawThermometer('rain_weather','mm','#17b0bd',0,100,0);
    drawWindDir('wind_direction_weather',0);
    drawEchartsDial('wind_speed_weather','m/s',0,50,30,40,0);
    drawEchartsDial('illum_weather','lx',0,5000,3500,4500,0);
    drawEchartsDial('pressure_weather','hPa',0,3000,1000,2000,0);
})();

// ================= 大棚套件1初始化 =================
(function() {
    var cfg = getCommonConfig();
    var localData = {
        ID: cfg.ID, KEY: cfg.KEY, server: cfg.server,
        lightMAC: cfg.gh1.lightMAC, stepMotorMAC: cfg.gh1.stepMotorMAC, rgbLedMAC: cfg.gh1.rgbLedMAC,
        threshold: [0,2000]
    };
    if (localStorage['lightIntensity']) {
        try { var old = JSON.parse(localStorage['lightIntensity']); if (old.threshold) localData.threshold = old.threshold; } catch(e){}
    }
    var rtc = null, connectFlag = 0, Mode = 0, stepMotorstate = 0, rgbLedstate = 0;

    var $slider = $('#nstSliderS_gh1');
    if ($slider.length) {
        $slider.attr('data-cur_min', localData.threshold[0]);
        $slider.attr('data-cur_max', localData.threshold[1]);
        $slider.nstSlider({
            left_grip_selector: "#leftGripS_gh1",
            right_grip_selector: "#rightGripS_gh1",
            value_bar_selector: "#barS_gh1",
            value_changed_callback: function (cause, leftValue, rightValue) {
                $('#leftLabelS_gh1').text(leftValue);
                $('#rightLabelS_gh1').text(rightValue);
                localData.threshold = [leftValue, rightValue];
                localStorage.setItem('lightIntensity', JSON.stringify({ threshold: localData.threshold }));
            }
        });
        $('#leftLabelS_gh1').text(localData.threshold[0]);
        $('#rightLabelS_gh1').text(localData.threshold[1]);
    }

    function setControlsByMode() {
        if (Mode) {
            $('#stepMotorOn_gh1, #stepMotorOff_gh1, #rgbLedOn_gh1, #rgbLedOff_gh1').prop('disabled', true);
            $('#nstSliderS_gh1').removeClass('nst-disabled');
        } else {
            $('#stepMotorOn_gh1, #stepMotorOff_gh1, #rgbLedOn_gh1, #rgbLedOff_gh1').prop('disabled', false);
            $('#nstSliderS_gh1').addClass('nst-disabled');
        }
    }

    function updateModeButtonStyle(mode) {
        if (mode) {
            $('#AutoMode_gh1').removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#HandMode_gh1').removeClass('btn-primary').addClass('btn-outline-secondary');
        } else {
            $('#HandMode_gh1').removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#AutoMode_gh1').removeClass('btn-primary').addClass('btn-outline-secondary');
        }
    }

    function getConnect() {
        if (rtc) rtc.disconnect();
        rtc = new WSNRTConnect(localData.ID, localData.KEY);
        rtc.setServerAddr(localData.server + ":28080");
        rtc.connect();
        rtc.onConnect = function() {
            connectFlag = 1;
            if (localData.lightMAC) rtc.sendMessage(localData.lightMAC, sensors.gh1.light.query);
            if (localData.stepMotorMAC) rtc.sendMessage(localData.stepMotorMAC, sensors.gh1.motor.query);
            if (localData.rgbLedMAC) rtc.sendMessage(localData.rgbLedMAC, sensors.gh1.led.query);
            setControlsByMode();
        };
        rtc.onConnectLost = function() {
            connectFlag = 0;
            message_show("大棚(光照)断开");
            $('#lightLink_gh1, #stepMotorLink_gh1, #rgbLedLink_gh1').text('离线').css('color','#dc3545');
        };
        rtc.onmessageArrive = function(mac, dat) {
            if (!dat.startsWith('{') || !dat.endsWith('}')) return;
            dat = dat.slice(1, -1);
            var its = dat.split(',');
            for (var x in its) {
                var t = its[x].split('=');
                if (t.length != 2) continue;
                if (mac == localData.lightMAC && t[0] == sensors.gh1.light.tag) {
                    var val = parseFloat(t[1]);
                    drawEchartsDial('illum_gh1','lx',0,5000,3000,4500,val);
                    $('#lightLink_gh1').text('在线').css('color','#198754');
                    var th = getThresholdConfig().gh1_light;
                    checkWarning('gh1_light', '大棚1光照度', val, 'lx', th.low, th.high);
                    if (Mode == 1) {
                        if (val >= localData.threshold[1]) {
                            if (stepMotorstate) rtc.sendMessage(localData.stepMotorMAC, sensors.gh1.motor.on);
                            if (rgbLedstate) rtc.sendMessage(localData.rgbLedMAC, sensors.gh1.led.off);
                        } else if (val < localData.threshold[0]) {
                            if (stepMotorstate) rtc.sendMessage(localData.stepMotorMAC, sensors.gh1.motor.off);
                            if (rgbLedstate) rtc.sendMessage(localData.rgbLedMAC, sensors.gh1.led.on);
                        }
                    }
                }
                if (mac == localData.stepMotorMAC && t[0] == sensors.gh1.motor.tag) {
                    stepMotorstate = 1;
                    $('#stepMotorLink_gh1').text('在线').css('color','#198754');
                    $('#stepMotorStatus_gh1').attr('src', t[1]==4 ? 'img/curtains-on.png' : 'img/curtains-off.png');
                }
                if (mac == localData.rgbLedMAC && t[0] == sensors.gh1.led.tag) {
                    rgbLedstate = 1;
                    $('#rgbLedLink_gh1').text('在线').css('color','#198754');
                    $('#rgbLedStatus_gh1').attr('src', t[1]==1 ? 'img/LED-on.png' : 'img/LED-off.png');
                }
            }
        };
    }
    getConnect();
    updateModeButtonStyle(Mode);

    $('#AutoMode_gh1').click(function() { 
        if(connectFlag){ 
            Mode = 1; 
            setControlsByMode();
            updateModeButtonStyle(Mode);
            message_show("自动模式"); 
        } else message_show("请先连接"); 
    });
    $('#HandMode_gh1').click(function() { 
        if(connectFlag){ 
            Mode = 0; 
            setControlsByMode();
            updateModeButtonStyle(Mode);
            message_show("手动模式"); 
        } else message_show("请先连接"); 
    });
    
    $('#stepMotorOn_gh1').click(function() { 
        if(connectFlag) {
            if(Mode == 0) rtc.sendMessage(localData.stepMotorMAC, sensors.gh1.motor.on);
            else message_show("请在手动模式下操作！");
        } else message_show("请先连接");
    });
    $('#stepMotorOff_gh1').click(function() { 
        if(connectFlag) {
            if(Mode == 0) rtc.sendMessage(localData.stepMotorMAC, sensors.gh1.motor.off);
            else message_show("请在手动模式下操作！");
        } else message_show("请先连接");
    });
    $('#rgbLedOn_gh1').click(function() { 
        if(connectFlag) {
            if(Mode == 0) rtc.sendMessage(localData.rgbLedMAC, sensors.gh1.led.on);
            else message_show("请在手动模式下操作！");
        } else message_show("请先连接");
    });
    $('#rgbLedOff_gh1').click(function() { 
        if(connectFlag) {
            if(Mode == 0) rtc.sendMessage(localData.rgbLedMAC, sensors.gh1.led.off);
            else message_show("请在手动模式下操作！");
        } else message_show("请先连接");
    });

    drawEchartsDial('illum_gh1','lx',0,5000,3000,4500,0);
})();

// ================= 大棚套件2初始化 =================
(function() {
    var cfg = getCommonConfig();
    var localData = {
        ID: cfg.ID, KEY: cfg.KEY, server: cfg.server,
        soilMAC: cfg.gh2.soilMAC, pumpMAC: cfg.gh2.pumpMAC,
        humidityTop: 50, humidityBottom: 30
    };
    if (localStorage['soilRegulation']) {
        try { var old = JSON.parse(localStorage['soilRegulation']); if (old.humidityTop) localData.humidityTop = old.humidityTop; if (old.humidityBottom) localData.humidityBottom = old.humidityBottom; } catch(e){}
    }
    $('#humidityTop_gh2').val(localData.humidityTop);
    $('#humidityBottom_gh2').val(localData.humidityBottom);
    var rtc = null, connectFlag = 0, pumpModeFlag = 0, autoModeFlag = 0;

    function setPumpButtonsByMode() {
        if (pumpModeFlag) {
            $('#pumpOn_gh2, #pumpOff_gh2').prop('disabled', true);
        } else {
            $('#pumpOn_gh2, #pumpOff_gh2').prop('disabled', false);
        }
    }

    function updateModeButtonStyle(mode) {
        if (mode) {
            $('#autoMode_gh2').removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#handMode_gh2').removeClass('btn-primary').addClass('btn-outline-secondary');
        } else {
            $('#handMode_gh2').removeClass('btn-outline-secondary').addClass('btn-primary');
            $('#autoMode_gh2').removeClass('btn-primary').addClass('btn-outline-secondary');
        }
    }

    function getConnect() {
        if (rtc) rtc.disconnect();
        rtc = new WSNRTConnect(localData.ID, localData.KEY);
        rtc.setServerAddr(localData.server + ":28080");
        rtc.connect();
        rtc.onConnect = function() {
            connectFlag = 1;
            if (localData.soilMAC) rtc.sendMessage(localData.soilMAC, sensors.gh2.soil.all);
            if (localData.pumpMAC) rtc.sendMessage(localData.pumpMAC, sensors.gh2.pump.query);
            setPumpButtonsByMode();
        };
        rtc.onConnectLost = function() {
            connectFlag = 0;
            message_show("大棚(土壤)断开");
            $('#temperStatus_gh2, #humidityStatus_gh2, #waterPumpStatus_gh2').text('离线').css('color','#dc3545');
        };
        rtc.onmessageArrive = function(mac, dat) {
            if (!dat.startsWith('{') || !dat.endsWith('}')) return;
            dat = dat.slice(1, -1);
            var its = dat.split(',');
            for (var x in its) {
                var t = its[x].split('=');
                if (t.length != 2) continue;
                if (mac == localData.soilMAC) {
                    if (t[0] == sensors.gh2.soil.tem) {
                        var val = parseFloat(t[1]);
                        drawThermometer('temp_gh2','℃','#ff7850',0,100,val);
                        $('#temperStatus_gh2').text('在线').css('color','#198754');
                        var th = getThresholdConfig().gh2_soilTemperature;
                        checkWarning('gh2_soilTemp', '土壤温度', val, '℃', th.low, th.high);
                    }
                    if (t[0] == sensors.gh2.soil.hum) {
                        var val = parseFloat(t[1]);
                        drawThermometer('humi_gh2','%','#27A9E3',0,100,val);
                        $('#humidityStatus_gh2').text('在线').css('color','#198754');
                        var th = getThresholdConfig().gh2_soilHumidity;
                        checkWarning('gh2_soilHum', '土壤湿度', val, '%', th.low, th.high);
                        if (pumpModeFlag && autoModeFlag) {
                            if (val <= localData.humidityBottom) rtc.sendMessage(localData.pumpMAC, sensors.gh2.pump.on);
                            else if (val >= localData.humidityTop) rtc.sendMessage(localData.pumpMAC, sensors.gh2.pump.off);
                        }
                    }
                }
                if (mac == localData.pumpMAC && t[0] == sensors.gh2.pump.tag) {
                    $('#waterPumpStatus_gh2').text('在线').css('color','#198754');
                    $('#pumpStatus_gh2').attr('src', (parseInt(t[1]) & 0x02) ? 'img/WaterPump-on.png' : 'img/WaterPump-off.png');
                }
            }
        };
    }
    getConnect();
    updateModeButtonStyle(pumpModeFlag);

    $('#autoMode_gh2').click(function() { 
        if(connectFlag) { 
            pumpModeFlag = 1; 
            setPumpButtonsByMode();
            updateModeButtonStyle(pumpModeFlag);
            message_show("智能模式"); 
            rtc.sendMessage(localData.soilMAC, sensors.gh2.soil.query_hum); 
        } else message_show("请先连接"); 
    });
    $('#handMode_gh2').click(function() { 
        if(connectFlag) { 
            pumpModeFlag = 0; 
            setPumpButtonsByMode();
            updateModeButtonStyle(pumpModeFlag);
            message_show("人工模式"); 
        } else message_show("请先连接"); 
    });
    $('#inputRange_gh2').click(function() {
        var top = parseInt($('#humidityTop_gh2').val()), bottom = parseInt($('#humidityBottom_gh2').val());
        if (top>=0 && top<=100 && bottom>=0 && bottom<=100 && top>bottom) {
            localData.humidityTop = top; localData.humidityBottom = bottom;
            localStorage.setItem('soilRegulation', JSON.stringify({ humidityTop: top, humidityBottom: bottom }));
            autoModeFlag = 1; message_show("阈值设置成功");
            if (connectFlag && pumpModeFlag) rtc.sendMessage(localData.soilMAC, sensors.gh2.soil.query_hum);
        } else { autoModeFlag=0; message_show("阈值不合理"); }
    });
    
    $('#pumpOn_gh2').click(function() { 
        if(connectFlag) {
            if(pumpModeFlag == 0) rtc.sendMessage(localData.pumpMAC, sensors.gh2.pump.on);
            else message_show("请在人工模式下操作！");
        } else message_show("请先连接");
    });
    $('#pumpOff_gh2').click(function() { 
        if(connectFlag) {
            if(pumpModeFlag == 0) rtc.sendMessage(localData.pumpMAC, sensors.gh2.pump.off);
            else message_show("请在人工模式下操作！");
        } else message_show("请先连接");
    });

    drawThermometer('temp_gh2','℃','#ff7850',0,100,0);
    drawThermometer('humi_gh2','%','#27A9E3',0,100,0);
})();

// ================= 数据查询 =================
function processHistoryData(dat) {
    var points = [];
    if (dat.datapoints && dat.datapoints.length > 0) {
        dat.datapoints.forEach(function(point) {
            if (Array.isArray(point)) {
                points.push([point[0] * 1000, point[1]]);
            } else if (point.timestamp && point.value) {
                points.push([point.timestamp * 1000, point.value]);
            }
        });
    }
    return points.sort(function(a, b) { return a[0] - b[0]; });
}

function exportCSV(data, filename) {
    if (!data || data.length === 0) { message_show("无数据可导出"); return; }
    var csv = '时间,数值\n';
    data.forEach(function(row) {
        csv += new Date(row[0]).toLocaleString() + ',' + row[1] + '\n';
    });
    var blob = new Blob([csv], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
}

var lastWeatherData = null;
var lastGh1Data = null;
var lastGh2Data = null;

$('#weatherQueryBtn').click(function() {
    var cfg = getCommonConfig();
    var myHisData = new WSNHistory(cfg.ID, cfg.KEY);
    myHisData.setServerAddr(cfg.server + ":8080");
    var time = $('#weatherTimeSelect').val();
    var param = $('#weatherParamSelect').val();
    var channel;
    if (param === 'light') {
        channel = cfg.weather.lightMAC + "_" + sensors.weather.light.tag;
    } else if (param === 'pressure') {
        channel = cfg.weather.tempHumMAC + "_" + sensors.weather.pressure.tag;
    } else {
        var tagMap = { 'tem': sensors.weather.weather.tem, 'hum': sensors.weather.weather.hum, 'rain': sensors.weather.weather.rain, 'fx': sensors.weather.weather.fx, 'fs': sensors.weather.weather.fs };
        channel = cfg.weather.tempHumMAC + "_" + tagMap[param];
    }
    myHisData[time](channel, function(dat) {
        if (dat.datapoints && dat.datapoints.length > 0) {
            var data = processHistoryData(dat);
            lastWeatherData = data;
            var title = $('#weatherParamSelect option:selected').text() + '历史数据';
            drawLineChart('weatherChart', data, title, title);
        } else {
            message_show("该时间段没有数据");
            lastWeatherData = null;
        }
    });
});

$('#gh1QueryBtn').click(function() {
    var cfg = getCommonConfig();
    var myHisData = new WSNHistory(cfg.ID, cfg.KEY);
    myHisData.setServerAddr(cfg.server + ":8080");
    var time = $('#gh1TimeSelect').val();
    var param = $('#gh1ParamSelect').val();
    var channel;
    if (param === 'light') {
        channel = cfg.gh1.lightMAC + "_" + sensors.gh1.light.tag;
    } else if (param === 'motor') {
        channel = cfg.gh1.stepMotorMAC + "_" + sensors.gh1.motor.tag;
    } else if (param === 'led') {
        channel = cfg.gh1.rgbLedMAC + "_" + sensors.gh1.led.tag;
    }
    myHisData[time](channel, function(dat) {
        if (dat.datapoints && dat.datapoints.length > 0) {
            var data = processHistoryData(dat);
            lastGh1Data = data;
            var title = $('#gh1ParamSelect option:selected').text() + '历史数据';
            drawLineChart('gh1Chart', data, title, '');
        } else {
            message_show("该时间段没有数据");
            lastGh1Data = null;
        }
    });
});

$('#gh2QueryBtn').click(function() {
    var cfg = getCommonConfig();
    var myHisData = new WSNHistory(cfg.ID, cfg.KEY);
    myHisData.setServerAddr(cfg.server + ":8080");
    var time = $('#gh2TimeSelect').val();
    var param = $('#gh2ParamSelect').val();
    var channel;
    if (param === 'soilTem') {
        channel = cfg.gh2.soilMAC + "_" + sensors.gh2.soil.tem;
    } else if (param === 'soilHum') {
        channel = cfg.gh2.soilMAC + "_" + sensors.gh2.soil.hum;
    } else if (param === 'pump') {
        channel = cfg.gh2.pumpMAC + "_" + sensors.gh2.pump.tag;
    }
    myHisData[time](channel, function(dat) {
        if (dat.datapoints && dat.datapoints.length > 0) {
            var data = processHistoryData(dat);
            lastGh2Data = data;
            var title = $('#gh2ParamSelect option:selected').text() + '历史数据';
            drawLineChart('gh2Chart', data, title, '');
        } else {
            message_show("该时间段没有数据");
            lastGh2Data = null;
        }
    });
});

$('#weatherExportBtn').click(function() {
    if (lastWeatherData) exportCSV(lastWeatherData, 'weather.csv');
    else message_show("请先查询数据");
});
$('#gh1ExportBtn').click(function() {
    if (lastGh1Data) exportCSV(lastGh1Data, 'gh1.csv');
    else message_show("请先查询数据");
});
$('#gh2ExportBtn').click(function() {
    if (lastGh2Data) exportCSV(lastGh2Data, 'gh2.csv');
    else message_show("请先查询数据");
});

// ================= 新增：模拟数据发送模块 =================
// 将各个套件的消息处理逻辑统一成一个全局函数
function onSensorMessage(mac, dataStr) {
    if (!dataStr.startsWith('{') || !dataStr.endsWith('}')) return;
    var inner = dataStr.slice(1, -1);
    var pairs = inner.split(',');
    var cfg = getCommonConfig();  // 获取当前配置

    for (var i = 0; i < pairs.length; i++) {
        var t = pairs[i].split('=');
        if (t.length != 2) continue;
        var tag = t[0];
        var value = parseFloat(t[1]);

        // 气象套件（温湿度一体MAC）
        if (mac == cfg.weather.tempHumMAC) {
            if (tag == sensors.weather.weather.tem) {
                drawThermometer('temp_weather', '℃', '#ff7850', -20, 80, value);
                $('#temperStatus_weather').text('在线').css('color', '#198754');
                var th = getThresholdConfig().weather_temperature;
                checkWarning('weather_temp', '气象温度', value, '℃', th.low, th.high);
            }
            else if (tag == sensors.weather.weather.hum) {
                drawThermometer('humi_weather', '%', '#27A9E3', 0, 100, value);
                $('#humidityStatus_weather').text('在线').css('color', '#198754');
                var th = getThresholdConfig().weather_humidity;
                checkWarning('weather_hum', '气象湿度', value, '%', th.low, th.high);
            }
            else if (tag == sensors.weather.weather.rain) {
                drawThermometer('rain_weather', 'mm', '#17b0bd', 0, 100, value);
                $('#rainStatus_weather').text('在线').css('color', '#198754');
            }
            else if (tag == sensors.weather.weather.fx) {
                drawWindDir('wind_direction_weather', value);
                $('#directionStatue_weather').text('在线').css('color', '#198754');
            }
            else if (tag == sensors.weather.weather.fs) {
                drawEchartsDial('wind_speed_weather', 'm/s', 0, 50, 30, 40, value);
                $('#speedStatus_weather').text('在线').css('color', '#198754');
                var th = getThresholdConfig().weather_windSpeed;
                checkWarning('weather_wind', '风速', value, 'm/s', th.low, th.high);
            }
            else if (tag == sensors.weather.fall.tag) {
                $('#fallStatus_weather').text('在线').css('color', '#198754');
                $('#dumpStatus_weather').attr('src', value ? 'img/diedao-on.png' : 'img/diedao.png');
            }
            else if (tag == sensors.weather.pressure.tag) {
                drawEchartsDial('pressure_weather', 'hPa', 0, 3000, 1000, 2000, value);
                $('#pressureStatus_weather').text('在线').css('color', '#198754');
                var th = getThresholdConfig().weather_pressure;
                checkWarning('weather_pressure', '大气压力', value, 'hPa', th.low, th.high);
            }
        }
        // 气象套件单独光照传感器
        else if (mac == cfg.weather.lightMAC && tag == sensors.weather.light.tag) {
            drawEchartsDial('illum_weather', 'lx', 0, 5000, 3500, 4500, value);
            $('#lightStatus_weather').text('在线').css('color', '#198754');
            var th = getThresholdConfig().weather_light;
            checkWarning('weather_light', '光照度', value, 'lx', th.low, th.high);
        }
        // 大棚套件1 - 光照度
        else if (mac == cfg.gh1.lightMAC && tag == sensors.gh1.light.tag) {
            drawEchartsDial('illum_gh1', 'lx', 0, 5000, 3000, 4500, value);
            $('#lightLink_gh1').text('在线').css('color', '#198754');
            var th = getThresholdConfig().gh1_light;
            checkWarning('gh1_light', '大棚1光照度', value, 'lx', th.low, th.high);
        }
        // 大棚套件2 - 土壤温湿度
        else if (mac == cfg.gh2.soilMAC) {
            if (tag == sensors.gh2.soil.tem) {
                drawThermometer('temp_gh2', '℃', '#ff7850', 0, 100, value);
                $('#temperStatus_gh2').text('在线').css('color', '#198754');
                var th = getThresholdConfig().gh2_soilTemperature;
                checkWarning('gh2_soilTemp', '土壤温度', value, '℃', th.low, th.high);
            }
            else if (tag == sensors.gh2.soil.hum) {
                drawThermometer('humi_gh2', '%', '#27A9E3', 0, 100, value);
                $('#humidityStatus_gh2').text('在线').css('color', '#198754');
                var th = getThresholdConfig().gh2_soilHumidity;
                checkWarning('gh2_soilHum', '土壤湿度', value, '%', th.low, th.high);
            }
        }
        // 可选：步进电机、补光灯、水泵的状态反馈（如需模拟控制，可另行扩展）
    }
}


// =====================================================================
// 后端 API 对接模块 (Flask Backend Integration)
// URL 参数 ?mode=iot 可切回原 IoT 模式，默认走 backend
// =====================================================================

// 全局数据源模式
var DATA_SOURCE_MODE = (function() {
    var params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'iot' ? 'iot' : 'backend';
})();

// API 基础地址
var API_BASE = 'http://localhost:5000/api';

// 当前登录用户信息
var currentUser = null;
// 后端实时数据缓存
var backendRealtimeCache = {};

console.log('[Backend] 数据源模式: ' + DATA_SOURCE_MODE + ', API_BASE: ' + API_BASE);

// ================= 传感器编码到图表元素的映射 =================
var SENSOR_MAP = {
    'weather_temp': { chartType: 'thermometer', elementId: 'temp_weather', unit: '°C', color: '#ff7850', min: -20, max: 80, statusEl: 'temperStatus_weather' },
    'weather_hum': { chartType: 'thermometer', elementId: 'humi_weather', unit: '%', color: '#27A9E3', min: 0, max: 100, statusEl: 'humidityStatus_weather' },
    'weather_rain': { chartType: 'thermometer', elementId: 'rain_weather', unit: 'mm', color: '#17b0bd', min: 0, max: 100, statusEl: 'rainStatus_weather' },
    'weather_wind_dir': { chartType: 'winddir', elementId: 'wind_direction_weather', unit: '°', statusEl: 'directionStatue_weather' },
    'weather_wind_speed': { chartType: 'dial', elementId: 'wind_speed_weather', unit: 'm/s', min: 0, max: 50, goodMax: 30, mediumMax: 40, statusEl: 'speedStatus_weather' },
    'weather_light': { chartType: 'dial', elementId: 'illum_weather', unit: 'lx', min: 0, max: 5000, goodMax: 3500, mediumMax: 4500, statusEl: 'lightStatus_weather' },
    'weather_pressure': { chartType: 'dial', elementId: 'pressure_weather', unit: 'hPa', min: 0, max: 3000, goodMax: 1000, mediumMax: 2000, statusEl: 'pressureStatus_weather' },
    'gh1_light': { chartType: 'dial', elementId: 'illum_gh1', unit: 'lx', min: 0, max: 5000, goodMax: 3000, mediumMax: 4500, statusEl: 'lightLink_gh1' },
    'gh2_soil_temp': { chartType: 'thermometer', elementId: 'temp_gh2', unit: '°C', color: '#ff7850', min: 0, max: 100, statusEl: 'temperStatus_gh2' },
    'gh2_soil_hum': { chartType: 'thermometer', elementId: 'humi_gh2', unit: '%', color: '#27A9E3', min: 0, max: 100, statusEl: 'humidityStatus_gh2' },
};

// ================= 从后端获取实时数据 =================
function fetchRealtimeFromBackend() {
    $.ajax({
        url: API_BASE + '/sensors/realtime',
        type: 'GET',
        xhrFields: { withCredentials: true },
        timeout: 5000,
        success: function(resp) {
            if (resp.success && resp.data) {
                backendRealtimeCache = resp.data;
                updateSensorDisplay(resp.data);
                checkAllThresholds(resp.data);
            }
        },
        error: function(xhr, status, error) {
            if (status === 'timeout') {
                console.warn('[Backend] 实时数据请求超时');
            }
        }
    });
}

// ================= 根据传感器类型更新图表和状态标签 =================
function updateSensorDisplay(data) {
    for (var code in SENSOR_MAP) {
        if (!SENSOR_MAP.hasOwnProperty(code)) continue;
        var info = data[code];
        var map = SENSOR_MAP[code];
        var statusEl = map.statusEl ? $('#' + map.statusEl) : null;

        if (info === undefined || info.value === undefined || info.value === null) {
            if (statusEl) statusEl.text('离线').css('color', '#dc3545');
            continue;
        }

        var val = parseFloat(info.value);
        if (statusEl) statusEl.text('在线').css('color', '#198754');

        switch (map.chartType) {
            case 'thermometer':
                if (typeof drawThermometer === 'function') {
                    drawThermometer(map.elementId, map.unit, map.color, map.min, map.max, val);
                }
                break;
            case 'dial':
                if (typeof drawEchartsDial === 'function') {
                    drawEchartsDial(map.elementId, map.unit, map.min, map.max, map.goodMax, map.mediumMax, val);
                }
                break;
            case 'winddir':
                if (typeof drawWindDir === 'function') {
                    drawWindDir(map.elementId, val);
                }
                break;
        }
    }

    // 处理执行器状态
    if (data['gh1_motor'] !== undefined) {
        $('#stepMotorLink_gh1').text('在线').css('color', '#198754');
        $('#stepMotorStatus_gh1').attr('src', parseInt(data['gh1_motor'].value) >= 1 ? 'img/curtains-on.png' : 'img/curtains-off.png');
    }
    if (data['gh1_led'] !== undefined) {
        $('#rgbLedLink_gh1').text('在线').css('color', '#198754');
        $('#rgbLedStatus_gh1').attr('src', parseInt(data['gh1_led'].value) >= 1 ? 'img/LED-on.png' : 'img/LED-off.png');
    }
    if (data['gh2_pump'] !== undefined) {
        $('#waterPumpStatus_gh2').text('在线').css('color', '#198754');
        $('#pumpStatus_gh2').attr('src', parseInt(data['gh2_pump'].value) >= 1 ? 'img/WaterPump-on.png' : 'img/WaterPump-off.png');
    }
}

// ================= 预警检查 =================
var BACKEND_THRESHOLD_KEY_MAP = {
    'weather_temp': { checkKey: 'weather_temp', sensorName: '气象温度', unit: '°C', lowKey: 'weather_temperature', highKey: 'weather_temperature' },
    'weather_hum': { checkKey: 'weather_hum', sensorName: '气象湿度', unit: '%', lowKey: 'weather_humidity', highKey: 'weather_humidity' },
    'weather_wind_speed': { checkKey: 'weather_wind_speed', sensorName: '风速', unit: 'm/s', lowKey: 'weather_windSpeed', highKey: 'weather_windSpeed' },
    'weather_light': { checkKey: 'weather_light', sensorName: '光照度', unit: 'lx', lowKey: 'weather_light', highKey: 'weather_light' },
    'weather_pressure': { checkKey: 'weather_pressure', sensorName: '大气压力', unit: 'hPa', lowKey: 'weather_pressure', highKey: 'weather_pressure' },
    'gh1_light': { checkKey: 'gh1_light', sensorName: '大棚1光照度', unit: 'lx', lowKey: 'gh1_light', highKey: 'gh1_light' },
    'gh2_soil_temp': { checkKey: 'gh2_soilTemp', sensorName: '土壤温度', unit: '°C', lowKey: 'gh2_soilTemperature', highKey: 'gh2_soilTemperature' },
    'gh2_soil_hum': { checkKey: 'gh2_soilHum', sensorName: '土壤湿度', unit: '%', lowKey: 'gh2_soilHumidity', highKey: 'gh2_soilHumidity' },
};

function checkAllThresholds(data) {
    var th = getThresholdConfig();
    for (var code in BACKEND_THRESHOLD_KEY_MAP) {
        if (!BACKEND_THRESHOLD_KEY_MAP.hasOwnProperty(code)) continue;
        var map = BACKEND_THRESHOLD_KEY_MAP[code];
        var info = data[code];
        if (!info || info.value === undefined || info.value === null) continue;
        var val = parseFloat(info.value);
        var lowTh = th[map.lowKey] ? th[map.lowKey].low : null;
        var highTh = th[map.highKey] ? th[map.highKey].high : null;
        if (lowTh !== null && highTh !== null) {
            checkWarning(map.checkKey, map.sensorName, val, map.unit, lowTh, highTh);
        }
    }
}

// ================= 历史查询 =================
function queryHistoryFromBackend(sensorCode, range, chartId, title, unit) {
    $.ajax({
        url: API_BASE + '/sensors/' + sensorCode + '/history?range=' + range,
        type: 'GET',
        xhrFields: { withCredentials: true },
        timeout: 15000,
        success: function(resp) {
            if (resp.success && resp.data && resp.data.length > 0) {
                var points = [];
                resp.data.forEach(function(row) {
                    var ts = new Date(row.recorded_at).getTime();
                    if (!isNaN(ts)) {
                        points.push([ts, row.value]);
                    }
                });
                points.sort(function(a, b) { return a[0] - b[0]; });
                // 缓存导出数据
                window._backendLastExportData = points;
                window._backendLastExportTitle = title;
                if (typeof drawLineChart === 'function') {
                    drawLineChart(chartId, points, title, unit || '');
                }
            } else {
                message_show('该时间段没有数据');
                window._backendLastExportData = null;
            }
        },
        error: function() {
            message_show('后端历史查询失败，请确认后端服务已启动');
            window._backendLastExportData = null;
        }
    });
}

// 后端传感器编码映射（查询用）
var SENSOR_CODE_QUERY_MAP = {
    weather: {
        tem: 'weather_temp', hum: 'weather_hum', rain: 'weather_rain',
        fx: 'weather_wind_dir', fs: 'weather_wind_speed',
        light: 'weather_light', pressure: 'weather_pressure'
    },
    gh1: { light: 'gh1_light', motor: 'gh1_motor', led: 'gh1_led' },
    gh2: { soilTem: 'gh2_soil_temp', soilHum: 'gh2_soil_hum', pump: 'gh2_pump' }
};

// 时间范围映射
var TIME_RANGE_MAP = {
    'queryLast1H': '1h', 'queryLast6H': '6h', 'queryLast12H': '12h',
    'queryLast1D': '1d', 'queryLast7D': '7d', 'queryLast1M': '1m'
};

// ================= 登录/登出 =================
function showLoginModal() {
    var modal = new bootstrap.Modal(document.getElementById('loginModal'));
    $('#loginError').hide().text('');
    $('#loginUsername').val('');
    $('#loginPassword').val('');
    modal.show();
}

function updateLoginUI() {
    if (currentUser) {
        var roleLabel = currentUser.role === 'admin' ? '管理员' : (currentUser.role === 'operator' ? '操作员' : '观察者');
        $('#loginArea').html(
            '<span class="user-badge">' +
            '<span class="role-tag">' + roleLabel + '</span>' +
            '<span>' + (currentUser.display_name || currentUser.username) + '</span>' +
            '<button class="btn btn-outline-danger btn-sm ms-2" id="logoutBtn">退出</button>' +
            '</span>'
        );
        $('#logoutBtn').click(handleLogout);
    } else {
        $('#loginArea').html('<button class="btn btn-outline-success btn-sm" id="loginBtn">登录</button>');
        $('#loginBtn').click(showLoginModal);
    }
}

function handleLogin(e) {
    e.preventDefault();
    var username = $('#loginUsername').val().trim();
    var password = $('#loginPassword').val();
    if (!username || !password) {
        $('#loginError').text('用户名和密码不能为空').show();
        return;
    }
    $.ajax({
        url: API_BASE + '/login',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ username: username, password: password }),
        xhrFields: { withCredentials: true },
        success: function(resp) {
            if (resp.success && resp.user) {
                currentUser = resp.user;
                updateLoginUI();
                var modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
                if (modal) modal.hide();
                message_show('欢迎，' + resp.user.display_name);
                // 保存到 sessionStorage 供跨页面使用
                sessionStorage.setItem('backend_user', JSON.stringify(resp.user));
                sessionStorage.setItem('backend_logged_in', 'true');
            } else {
                $('#loginError').text(resp.message || '登录失败').show();
            }
        },
        error: function(xhr) {
            var msg = '登录失败，请检查后端服务是否启动';
            try {
                var r = JSON.parse(xhr.responseText);
                if (r.message) msg = r.message;
            } catch(e) {}
            $('#loginError').text(msg).show();
        }
    });
}

function handleLogout() {
    $.ajax({
        url: API_BASE + '/logout',
        type: 'POST',
        xhrFields: { withCredentials: true },
        success: function() {
            currentUser = null;
            sessionStorage.removeItem('backend_user');
            sessionStorage.removeItem('backend_logged_in');
            updateLoginUI();
            message_show('已退出登录');
        }
    });
}

// 启动时检查会话
function checkBackendSession() {
    $.ajax({
        url: API_BASE + '/session',
        type: 'GET',
        xhrFields: { withCredentials: true },
        success: function(resp) {
            if (resp.success && resp.logged_in && resp.user) {
                currentUser = resp.user;
                sessionStorage.setItem('backend_user', JSON.stringify(resp.user));
                sessionStorage.setItem('backend_logged_in', 'true');
            }
            updateLoginUI();
        },
        error: function() {
            updateLoginUI();
        }
    });
}

// ================= 导出CSV（后端模式） =================
function exportBackendCSV() {
    var data = window._backendLastExportData;
    var title = window._backendLastExportTitle || 'sensor_data';
    if (!data || data.length === 0) { message_show('无数据可导出'); return; }
    var csv = '时间,数值\n';
    data.forEach(function(row) {
        csv += new Date(row[0]).toLocaleString() + ',' + row[1] + '\n';
    });
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = title + '.csv';
    a.click();
}

// ================= 后端模式下的阈值保存 =================
function saveThresholdToBackend(sensorCode, low, high) {
    $.ajax({
        url: API_BASE + '/threshold',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ sensor_code: sensorCode, low: low, high: high }),
        xhrFields: { withCredentials: true },
        success: function(resp) {
            if (resp.success) {
                message_show('阈值已同步到后端');
            }
        },
        error: function() {
            console.warn('[Backend] 阈值同步失败');
        }
    });
}

// ================= 初始化后端模式 =================
$(function() {
    if (DATA_SOURCE_MODE !== 'backend') {
        console.log('[Backend] 当前为 IoT 模式，后端模块未激活。可通过 ?mode=backend 切换');
        return;
    }

    console.log('[Backend] 后端模式已激活');

    // 检查登录会话
    checkBackendSession();

    // 绑定登录模态框事件
    $('#loginBtn').click(showLoginModal);
    $('#loginForm').submit(handleLogin);

    // 每3秒实时数据轮询
    var backendTimer = setInterval(fetchRealtimeFromBackend, 3000);
    // 启动时立即拉取一次
    fetchRealtimeFromBackend();

    // ---- 重写查询按钮逻辑（走后端 API） ----
    $('#weatherQueryBtn').off('click').click(function() {
        var param = $('#weatherParamSelect').val();
        var timeRange = $('#weatherTimeSelect').val();
        var sensorCode = SENSOR_CODE_QUERY_MAP.weather[param];
        var title = $('#weatherParamSelect option:selected').text() + '历史数据';
        if (sensorCode) {
            queryHistoryFromBackend(sensorCode, TIME_RANGE_MAP[timeRange] || '1h', 'weatherChart', title, '');
        }
    });
    $('#gh1QueryBtn').off('click').click(function() {
        var param = $('#gh1ParamSelect').val();
        var timeRange = $('#gh1TimeSelect').val();
        var sensorCode = SENSOR_CODE_QUERY_MAP.gh1[param];
        var title = $('#gh1ParamSelect option:selected').text() + '历史数据';
        if (sensorCode) {
            queryHistoryFromBackend(sensorCode, TIME_RANGE_MAP[timeRange] || '1h', 'gh1Chart', title, '');
        }
    });
    $('#gh2QueryBtn').off('click').click(function() {
        var param = $('#gh2ParamSelect').val();
        var timeRange = $('#gh2TimeSelect').val();
        var sensorCode = SENSOR_CODE_QUERY_MAP.gh2[param];
        var title = $('#gh2ParamSelect option:selected').text() + '历史数据';
        if (sensorCode) {
            queryHistoryFromBackend(sensorCode, TIME_RANGE_MAP[timeRange] || '1h', 'gh2Chart', title, '');
        }
    });

    // ---- 重写导出按钮逻辑 ----
    $('#weatherExportBtn').off('click').click(exportBackendCSV);
    $('#gh1ExportBtn').off('click').click(exportBackendCSV);
    $('#gh2ExportBtn').off('click').click(exportBackendCSV);

    // ---- 阈值保存同步到后端 ----
    $('#saveThresholdBtn').off('click').click(function() {
        var newThreshold = {
            weather_temperature: { low: parseFloat($('#threshold_weather_temperature_low').val()), high: parseFloat($('#threshold_weather_temperature_high').val()) },
            weather_humidity: { low: parseFloat($('#threshold_weather_humidity_low').val()), high: parseFloat($('#threshold_weather_humidity_high').val()) },
            weather_windSpeed: { low: parseFloat($('#threshold_weather_windSpeed_low').val()), high: parseFloat($('#threshold_weather_windSpeed_high').val()) },
            weather_light: { low: parseFloat($('#threshold_weather_light_low').val()), high: parseFloat($('#threshold_weather_light_high').val()) },
            weather_pressure: { low: parseFloat($('#threshold_weather_pressure_low').val()), high: parseFloat($('#threshold_weather_pressure_high').val()) },
            gh1_light: { low: parseFloat($('#threshold_gh1_light_low').val()), high: parseFloat($('#threshold_gh1_light_high').val()) },
            gh2_soilTemperature: { low: parseFloat($('#threshold_gh2_soilTemperature_low').val()), high: parseFloat($('#threshold_gh2_soilTemperature_high').val()) },
            gh2_soilHumidity: { low: parseFloat($('#threshold_gh2_soilHumidity_low').val()), high: parseFloat($('#threshold_gh2_soilHumidity_high').val()) }
        };
        saveThresholdConfig(newThreshold);
        // 同步到后端
        var sensorCodeMap = {
            'weather_temperature': 'weather_temp', 'weather_humidity': 'weather_hum',
            'weather_windSpeed': 'weather_wind_speed', 'weather_light': 'weather_light',
            'weather_pressure': 'weather_pressure', 'gh1_light': 'gh1_light',
            'gh2_soilTemperature': 'gh2_soil_temp', 'gh2_soilHumidity': 'gh2_soil_hum'
        };
        for (var key in sensorCodeMap) {
            if (sensorCodeMap.hasOwnProperty(key)) {
                saveThresholdToBackend(sensorCodeMap[key], newThreshold[key].low, newThreshold[key].high);
            }
        }
        message_show('阈值配置已保存');
    });

    console.log('[Backend] 查询/导出/阈值按钮已绑定后端接口');
});

console.log('[Backend] 后端API对接模块加载完成');
console.log('  模式: ' + DATA_SOURCE_MODE);
console.log('  API:  ' + API_BASE);
console.log('  可用账号: admin/admin123, operator/operator123, viewer/viewer123');