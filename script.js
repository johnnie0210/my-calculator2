const state = {
  current: '0',
  previous: null,
  operator: null,
  resetNext: false,
};

const display = document.getElementById('display');
const copyBtn = document.getElementById('copyBtn');
const themeBtn = document.getElementById('themeBtn');
const historyToggleBtn = document.getElementById('historyToggleBtn');
const historyClearBtn = document.getElementById('historyClearBtn');
const historyPanel = document.getElementById('historyPanel');
const historyList = document.getElementById('historyList');
const historyEmpty = document.getElementById('historyEmpty');
const historyCount = document.getElementById('historyCount');
const toast = document.getElementById('toast');

let clearState = 'AC';
let historyEntries = [];
let historyOpen = false;

const OPERATOR_DISPLAY = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function updateDisplay() {
  display.textContent = state.current;
}

function inputDigit(digit) {
  if (state.resetNext) {
    state.current = digit;
    state.resetNext = false;
  } else {
    if (state.current === '0' && digit !== '.') {
      state.current = digit;
    } else {
      state.current += digit;
    }
  }
}

function inputDecimal() {
  if (state.resetNext) {
    state.current = '0.';
    state.resetNext = false;
    return;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
  }
}

function clearAll() {
  state.current = '0';
  state.previous = null;
  state.operator = null;
  state.resetNext = false;
}

function clearEntry() {
  state.current = '0';
  state.resetNext = false;
}

function handleClear() {
  if (clearState === 'AC') {
    clearAll();
  } else {
    clearEntry();
    clearState = 'AC';
    document.querySelector('[data-action="clear"]').textContent = 'AC';
  }
  updateDisplay();
}

function toggleSign() {
  if (state.current === '0') return;
  if (state.current.startsWith('-')) {
    state.current = state.current.slice(1);
  } else {
    state.current = '-' + state.current;
  }
}

function percent() {
  const num = parseFloat(state.current);
  state.current = String(num / 100);
}

function calculate(a, operator, b) {
  const left = parseFloat(a);
  const right = parseFloat(b);
  switch (operator) {
    case '+': return left + right;
    case '-': return left - right;
    case '*': return left * right;
    case '/':
      if (right === 0) return '오류';
      return left / right;
    default: return right;
  }
}

function formatResult(value) {
  if (value === '오류') return value;
  const num = parseFloat(value);
  if (Number.isInteger(num)) {
    return String(num);
  }
  const str = String(num);
  if (str.length > 14) {
    return num.toExponential(6);
  }
  return str;
}

function handleOperator(op) {
  const currentNum = state.current;

  if (state.operator && !state.resetNext) {
    const result = calculate(state.previous, state.operator, currentNum);
    state.current = formatResult(String(result));
    if (state.current === '오류') {
      state.operator = null;
      state.previous = null;
      state.resetNext = true;
      updateDisplay();
      return;
    }
  }

  state.previous = state.current;
  state.operator = op;
  state.resetNext = true;
}

function handleEquals() {
  if (!state.operator) return;

  const expression = `${state.previous} ${OPERATOR_DISPLAY[state.operator] || state.operator} ${state.current}`;
  const result = calculate(state.previous, state.operator, state.current);
  const formatted = formatResult(String(result));

  state.current = formatted;
  if (formatted !== '오류') {
    state.previous = state.current;
    addHistory(expression, state.current);
  } else {
    state.previous = null;
  }
  state.operator = null;
  state.resetNext = true;
}

function addHistory(expression, result) {
  historyEntries.unshift({ expression, result });
  if (historyEntries.length > 50) {
    historyEntries = historyEntries.slice(0, 50);
  }
  saveHistory();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  if (historyEntries.length === 0) {
    historyEmpty.style.display = 'block';
    historyCount.textContent = '(0)';
    historyClearBtn.classList.remove('visible');
    return;
  }
  historyEmpty.style.display = 'none';
  historyCount.textContent = `(${historyEntries.length})`;
  historyClearBtn.classList.add('visible');

  historyEntries.forEach((entry) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <span class="history-item-expression">${entry.expression}</span>
      <span class="history-item-result">${entry.result}</span>
    `;
    historyList.appendChild(item);
  });
}

function toggleHistory() {
  historyOpen = !historyOpen;
  historyPanel.classList.toggle('open', historyOpen);
}

function clearHistory() {
  historyEntries = [];
  saveHistory();
  renderHistory();
}

function saveHistory() {
  sessionStorage.setItem('calcHistory', JSON.stringify(historyEntries));
}

function loadHistory() {
  try {
    const saved = sessionStorage.getItem('calcHistory');
    if (saved) {
      historyEntries = JSON.parse(saved);
      renderHistory();
    }
  } catch (e) {
    historyEntries = [];
  }
}

function copyResult() {
  const text = display.textContent;
  navigator.clipboard.writeText(text).then(() => {
    showToast('복사됨');
  }).catch(() => {
    showToast('복사 실패');
  });
}

let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 1500);
}

let darkMode = false;

function applyTheme(isDark) {
  darkMode = isDark;
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeBtn.textContent = '☀️';
    themeBtn.title = '라이트 모드로 전환';
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeBtn.textContent = '🌙';
    themeBtn.title = '다크 모드로 전환';
  }
  sessionStorage.setItem('calcTheme', isDark ? 'dark' : 'light');
}

function toggleTheme() {
  applyTheme(!darkMode);
}

function loadTheme() {
  const saved = sessionStorage.getItem('calcTheme');
  applyTheme(saved === 'dark');
}

document.querySelector('.buttons').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  const value = btn.dataset.value;

  if (action === 'digit') {
    inputDigit(value);
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
  } else if (action === 'decimal') {
    inputDecimal();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
  } else if (action === 'clear') {
    handleClear();
    return;
  } else if (action === 'toggle-sign') {
    toggleSign();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
  } else if (action === 'percent') {
    percent();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
  } else if (action === 'operator') {
    handleOperator(value);
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
  } else if (action === 'equals') {
    handleEquals();
    clearState = 'AC';
    document.querySelector('[data-action="clear"]').textContent = 'AC';
  }

  updateDisplay();
});

copyBtn.addEventListener('click', copyResult);
themeBtn.addEventListener('click', toggleTheme);
historyToggleBtn.addEventListener('click', toggleHistory);
historyClearBtn.addEventListener('click', clearHistory);

document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9') {
    inputDigit(e.key);
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === '.') {
    e.preventDefault();
    inputDecimal();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === ',') {
    e.preventDefault();
    inputDecimal();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === 'Enter' || e.key === '=') {
    e.preventDefault();
    handleEquals();
    clearState = 'AC';
    document.querySelector('[data-action="clear"]').textContent = 'AC';
    updateDisplay();
  } else if (e.key === 'Escape') {
    handleClear();
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    if (state.current.length > 1) {
      state.current = state.current.slice(0, -1);
    } else {
      state.current = '0';
    }
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === '+' || e.key === '-') {
    handleOperator(e.key);
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === '*') {
    handleOperator('*');
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === '/') {
    e.preventDefault();
    handleOperator('/');
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === '%') {
    percent();
    clearState = 'C';
    document.querySelector('[data-action="clear"]').textContent = 'C';
    updateDisplay();
  } else if (e.key === 'c' || e.key === 'C') {
    handleClear();
  }
});

loadTheme();
loadHistory();
