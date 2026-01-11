window.onload = function () {
  let canvas = document.getElementById("chartCanvas");
  let context = canvas.getContext("2d");

  let width = canvas.width;
  let height = canvas.height;

  let xIncrement = 150;
  let yIncrement = 100;
  let valueIncrement = 20;
  let textOffset = 5;

  let toggleBtn = document.getElementById("toggleBtn");
  let resetBtn = document.getElementById("resetBtn");
  let exportBtn = document.getElementById("exportBtn");

  let speedInput = document.getElementById("speedInput");
  let speedValue = document.getElementById("speedValue");

  let minInput = document.getElementById("minInput");
  let maxInput = document.getElementById("maxInput");

  let gridToggle = document.getElementById("gridToggle");
  let smoothToggle = document.getElementById("smoothToggle");
  let chartType = document.getElementById("chartType");
  let themeSelect = document.getElementById("themeSelect");

  let tooltip = document.getElementById("tooltip");

  let statCurrent = document.getElementById("statCurrent");
  let statMin = document.getElementById("statMin");
  let statMax = document.getElementById("statMax");
  let statAvg = document.getElementById("statAvg");
  let statTrend = document.getElementById("statTrend");

  let series = [
    { name: "A", color: "green", data: [] },
    { name: "B", color: "blue", data: [] },
    { name: "C", color: "red", data: [] }
  ];

  let running = true;
  let timerId = null;

  let themes = {
    light: {
      background: "white",
      grid: "gray",
      labels: "black",
      seriesColors: ["green", "blue", "red"]
    },
    dark: {
      background: "#111",
      grid: "#444",
      labels: "#ddd",
      seriesColors: ["#00ff7f", "#00bfff", "#ff6666"]
    },
    contrast: {
      background: "#000",
      grid: "#fff",
      labels: "#fff",
      seriesColors: ["#00ff00", "#ffff00", "#ff00ff"]
    }
  };

  function applyTheme() {
    document.body.classList.remove("theme-dark", "theme-contrast");
    let t = themeSelect.value;

    if (t === "dark") document.body.classList.add("theme-dark");
    if (t === "contrast") document.body.classList.add("theme-contrast");

    let tc = themes[t].seriesColors;
    for (let i = 0; i < series.length; i++) series[i].color = tc[i];
    draw();
  }

  function clamp(v, minV, maxV) {
    if (v < minV) return minV;
    if (v > maxV) return maxV;
    return v;
  }

  function getMinMax() {
    let minV = parseInt(minInput.value);
    let maxV = parseInt(maxInput.value);

    if (isNaN(minV)) minV = 0;
    if (isNaN(maxV)) maxV = height;

    if (maxV < minV) {
      let tmp = maxV;
      maxV = minV;
      minV = tmp;
    }

    minV = clamp(minV, 0, height);
    maxV = clamp(maxV, 0, height);

    return { minV: minV, maxV: maxV };
  }

  function generateRandomNumber(minV, maxV) {
    return parseInt(minV + Math.random() * (maxV - minV));
  }

  function initData() {
    let mm = getMinMax();
    for (let s = 0; s < series.length; s++) {
      series[s].data = [];
      for (let i = 0; i <= width; i += valueIncrement) {
        series[s].data[i / valueIncrement] = generateRandomNumber(mm.minV, mm.maxV);
      }
    }
  }

  function drawVerticalLines(color) {
    context.strokeStyle = color;
    context.lineWidth = 1;

    for (let i = 0; i < width; i += xIncrement) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i, height);
      context.stroke();
    }
  }

  function drawHorizontalLines(color) {
    context.strokeStyle = color;
    context.lineWidth = 1;

    for (let i = 0; i < height; i += yIncrement) {
      context.beginPath();
      context.moveTo(0, i);
      context.lineTo(width, i);
      context.stroke();
    }
  }

  function drawVerticalLabels(color) {
    context.fillStyle = color;
    for (let i = 0; i < height; i += yIncrement) {
      context.fillText(height - i, textOffset, i + 2 * textOffset);
    }
  }

  function drawHorizontalLabels(color) {
    context.fillStyle = color;
    for (let i = 0; i < width; i += xIncrement) {
      context.fillText(i, i + textOffset, height - textOffset);
    }
  }

  function getSmoothedData(arr) {
    let out = [];
    for (let i = 0; i < arr.length; i++) {
      let sum = 0;
      let cnt = 0;
      for (let k = -1; k <= 1; k++) {
        let idx = i + k;
        if (idx >= 0 && idx < arr.length) {
          sum += arr[idx];
          cnt++;
        }
      }
      out[i] = sum / cnt;
    }
    return out;
  }

  function drawLineOrArea(s, isArea) {
    let data = s.data;
    if (smoothToggle.checked) data = getSmoothedData(data);

    context.strokeStyle = s.color;
    context.lineWidth = 3;

    context.beginPath();
    context.moveTo(0, height - data[0]);

    for (let i = 1; i < data.length; i++) {
      context.lineTo(i * valueIncrement, height - data[i]);
    }

    context.stroke();

    if (isArea) {
      context.fillStyle = s.color;
      context.globalAlpha = 0.15;
      context.lineTo(width, height);
      context.lineTo(0, height);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
    }
  }

  function drawScatter(s) {
    let data = s.data;
    if (smoothToggle.checked) data = getSmoothedData(data);

    context.fillStyle = s.color;
    for (let i = 0; i < data.length; i++) {
      let x = i * valueIncrement;
      let y = height - data[i];
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBars(s, barIndex, barCount) {
    let data = s.data;
    if (smoothToggle.checked) data = getSmoothedData(data);

    let barWidth = Math.max(2, valueIncrement / (barCount + 1));
    context.fillStyle = s.color;
    context.globalAlpha = 0.7;

    for (let i = 0; i < data.length; i++) {
      let xBase = i * valueIncrement;
      let x = xBase + barIndex * barWidth;
      let y = height - data[i];
      let h = data[i];
      context.fillRect(x, y, barWidth - 1, h);
    }

    context.globalAlpha = 1;
  }

  function drawChart() {
    let type = chartType.value;

    for (let s = 0; s < series.length; s++) {
      if (type === "line") drawLineOrArea(series[s], false);
      else if (type === "area") drawLineOrArea(series[s], true);
      else if (type === "scatter") drawScatter(series[s]);
      else if (type === "bar") drawBars(series[s], s, series.length);
    }
  }

  function drawBackground(bg) {
    context.fillStyle = bg;
    context.fillRect(0, 0, width, height);
  }

  function updateStats() {
    let arr = series[0].data;
    if (arr.length === 0) return;

    let current = arr[arr.length - 1];

    let minV = arr[0];
    let maxV = arr[0];
    let sum = 0;

    for (let i = 0; i < arr.length; i++) {
      sum += arr[i];
      if (arr[i] < minV) minV = arr[i];
      if (arr[i] > maxV) maxV = arr[i];
    }

    let avg = sum / arr.length;

    statCurrent.innerText = current.toFixed(0);
    statMin.innerText = minV.toFixed(0);
    statMax.innerText = maxV.toFixed(0);
    statAvg.innerText = avg.toFixed(1);

    if (arr.length >= 2) {
      let prev = arr[arr.length - 2];
      if (current > prev) statTrend.innerText = "Rising";
      else if (current < prev) statTrend.innerText = "Falling";
      else statTrend.innerText = "Stable";
    } else {
      statTrend.innerText = "-";
    }
  }

  function draw() {
    let t = themeSelect.value;
    let theme = themes[t];

    context.clearRect(0, 0, width, height);
    drawBackground(theme.background);

    if (gridToggle.checked) {
      drawVerticalLines(theme.grid);
      drawHorizontalLines(theme.grid);
      drawVerticalLabels(theme.labels);
      drawHorizontalLabels(theme.labels);
    }

    drawChart();
    updateStats();
  }

  function generateNewValues() {
    let mm = getMinMax();

    for (let s = 0; s < series.length; s++) {
      let base = generateRandomNumber(mm.minV, mm.maxV);

      if (s === 1) base = clamp(base + 40, 0, height);
      if (s === 2) base = clamp(base - 40, 0, height);

      series[s].data.push(base);
      series[s].data.shift();
    }
  }

  function startTimer() {
    stopTimer();
    let ms = parseInt(speedInput.value);
    timerId = setInterval(function () {
      if (!running) return;
      generateNewValues();
      draw();
    }, ms);
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  canvas.addEventListener("mousemove", function (ev) {
    let rect = canvas.getBoundingClientRect();
    let x = ev.clientX - rect.left;
    let y = ev.clientY - rect.top;

    let idx = Math.round(x / valueIncrement);
    if (idx < 0) idx = 0;
    if (idx >= series[0].data.length) idx = series[0].data.length - 1;

    let val = series[0].data[idx];

    tooltip.classList.remove("hidden");
    tooltip.style.left = x + "px";
    tooltip.style.top = y + "px";
    tooltip.innerText = `x=${idx * valueIncrement}, value=${val.toFixed(0)}`;
  });

  canvas.addEventListener("mouseleave", function () {
    tooltip.classList.add("hidden");
  });

  exportBtn.addEventListener("click", function () {
    let url = canvas.toDataURL("image/png");
    let a = document.createElement("a");
    a.href = url;
    a.download = "chart.png";
    a.click();
  });

  toggleBtn.addEventListener("click", function () {
    running = !running;
    toggleBtn.innerText = running ? "Pause" : "Start";
  });

  resetBtn.addEventListener("click", function () {
    initData();
    draw();
  });

  speedInput.addEventListener("input", function () {
    speedValue.innerText = speedInput.value;
  });

  speedInput.addEventListener("change", function () {
    startTimer();
  });

  minInput.addEventListener("change", function () {
    initData();
    draw();
  });

  maxInput.addEventListener("change", function () {
    initData();
    draw();
  });

  gridToggle.addEventListener("change", function () {
    draw();
  });

  smoothToggle.addEventListener("change", function () {
    draw();
  });

  chartType.addEventListener("change", function () {
    draw();
  });

  themeSelect.addEventListener("change", function () {
    applyTheme();
  });

  speedValue.innerText = speedInput.value;
  maxInput.value = height.toString();

  applyTheme();
  initData();
  draw();
  startTimer();
};
