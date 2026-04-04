// Account Data
let balance: number = 5000;
let correctPin: number = 1234;
let pinAttempts: number = 3;
let transactionHistory: Array<{type: string, amount: number, date: string, balance: number}> = [];
let currentTransaction: {type: string, amount: number} | null = null;

// Initialize
window.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);
});

// Update Clock
function updateClock(): void {
  let now = new Date();
  let hours = ("0" + now.getHours()).slice(-2);
  let minutes = ("0" + now.getMinutes()).slice(-2);
  let clockElement = document.getElementById("clock");
  if (clockElement) {
    (clockElement as HTMLElement).innerText = hours + ":" + minutes;
  }
}

// Change screens
function showScreen(id: string): void {
  let screens = document.querySelectorAll(".screen-page");
  screens.forEach(screen => {
    screen.classList.remove("active");
  });
  let element = document.getElementById(id);
  if (element) {
    element.classList.add("active");
  }
}

// Navigation
function goToPin(): void {
  pinAttempts = 3;
  updatePinAttempts();
  (document.getElementById("pinInput") as HTMLInputElement).value = "";
  showScreen("pin-screen");
  setTimeout(() => {
    (document.getElementById("pinInput") as HTMLInputElement).focus();
  }, 100);
}

function goToWelcome(): void {
  showScreen("welcome-screen");
}

function backToMenu(): void {
  clearErrors();
  (document.getElementById("depositAmount") as HTMLInputElement).value = "";
  (document.getElementById("withdrawAmount") as HTMLInputElement).value = "";
  showScreen("menu-screen");
}

function goToDeposit(): void {
  clearErrors();
  showScreen("deposit-screen");
}

function goToWithdraw(): void {
  clearErrors();
  let balanceDisplay = document.getElementById("currentBalance");
  if (balanceDisplay) {
    balanceDisplay.innerText = "Available Balance: Rs. " + formatCurrency(balance);
  }
  showScreen("withdraw-screen");
}

function changePin(): void {
  (document.getElementById("oldPin") as HTMLInputElement).value = "";
  (document.getElementById("newPin") as HTMLInputElement).value = "";
  (document.getElementById("confirmPin") as HTMLInputElement).value = "";
  document.getElementById("changePinError")!.innerText = "";
  showScreen("changepin-screen");
}

// PIN Verification
function verifyPin(): void {
  let pin = Number((document.getElementById("pinInput") as HTMLInputElement).value);
  let error = document.getElementById("pinError") as HTMLElement;

  error.innerText = "";

  if (pin === correctPin) {
    error.innerText = "";
    pinAttempts = 3;
    let greeting = document.getElementById("userGreeting");
    if (greeting) {
      (greeting as HTMLElement).innerText = "Welcome at " + new Date().toLocaleTimeString();
    }
    showScreen("menu-screen");
  } else {
    pinAttempts--;
    updatePinAttempts();
    error.innerText = "❌ Wrong PIN! Attempts remaining: " + pinAttempts;
    if (pinAttempts <= 0) {
      error.innerText = "🔒 Card blocked. Too many attempts!";
      setTimeout(() => {
        showScreen("welcome-screen");
      }, 2000);
    }
  }
}

function updatePinAttempts(): void {
  let attemptsDisplay = document.getElementById("pinAttempts");
  if (attemptsDisplay) {
    if (pinAttempts > 0) {
      attemptsDisplay.innerText = "Attempts remaining: " + pinAttempts;
    }
  }
}

// Balance
function showBalance(): void {
  let balanceDisplay = document.getElementById("balanceDisplay");
  if (balanceDisplay) {
    balanceDisplay.innerText = "Rs. " + formatCurrency(balance);
  }
  let timeDisplay = document.getElementById("balanceTime");
  if (timeDisplay) {
    timeDisplay.innerText = "As on " + new Date().toLocaleString();
  }
  showScreen("balance-screen");
}

// Deposit Money
function depositMoney(): void {
  let amount = Number((document.getElementById("depositAmount") as HTMLInputElement).value);
  let error = document.getElementById("depositError");
  
  if (!error) return;
  error.innerText = "";

  if (amount < 100) {
    error.innerText = "Minimum deposit amount is Rs. 100";
    return;
  }

  if (amount > 50000) {
    error.innerText = "Maximum deposit limit is Rs. 50,000";
    return;
  }

  currentTransaction = {type: "Deposit", amount: amount};
  showConfirmation("Deposit", amount, balance + amount);
}

// Withdraw Money
function withdrawMoney(): void {
  let amount = Number((document.getElementById("withdrawAmount") as HTMLInputElement).value);
  let error = document.getElementById("withdrawError");
  
  if (!error) return;
  error.innerText = "";

  if (amount < 100) {
    error.innerText = "Minimum withdrawal amount is Rs. 100";
    return;
  }

  if (amount > balance) {
    error.innerText = "❌ Insufficient balance available";
    return;
  }

  currentTransaction = {type: "Withdraw", amount: amount};
  showConfirmation("Withdraw", amount, balance - amount);
}

// Show Confirmation
function showConfirmation(type: string, amount: number, newBalance: number): void {
  let confirmTitle = document.getElementById("confirmTitle");
  let confirmType = document.getElementById("confirmType");
  let confirmAmount = document.getElementById("confirmAmount");
  let confirmTime = document.getElementById("confirmTime");
  let confirmBalance = document.getElementById("confirmBalance");

  if (confirmTitle) confirmTitle.innerText = "Confirm " + type;
  if (confirmType) confirmType.innerText = type;
  if (confirmAmount) confirmAmount.innerText = "Rs. " + formatCurrency(amount);
  if (confirmTime) confirmTime.innerText = new Date().toLocaleString();
  if (confirmBalance) confirmBalance.innerText = "Rs. " + formatCurrency(newBalance);

  showScreen("confirmation-screen");
}

// Confirm Transaction
function confirmTransaction(): void {
  if (!currentTransaction) return;

  if (currentTransaction.type === "Deposit") {
    balance += currentTransaction.amount;
  } else if (currentTransaction.type === "Withdraw") {
    balance -= currentTransaction.amount;
  }

  addTransactionToHistory(currentTransaction.type, currentTransaction.amount);
  showSuccessScreen(currentTransaction.type, currentTransaction.amount);
}

// Cancel Transaction
function cancelTransaction(): void {
  currentTransaction = null;
  backToMenu();
}

// Add to History
function addTransactionToHistory(type: string, amount: number): void {
  let transaction = {
    type: type,
    amount: amount,
    date: new Date().toLocaleString(),
    balance: balance
  };
  transactionHistory.unshift(transaction);
  if (transactionHistory.length > 10) {
    transactionHistory.pop();
  }
}

// Show Success Screen
function showSuccessScreen(type: string, amount: number): void {
  let successTitle = document.getElementById("successTitle");
  let successMessage = document.getElementById("successMessage");
  let refId = document.getElementById("refId");
  let recTime = document.getElementById("recTime");

  if (successTitle) successTitle.innerText = type + " Successful ✓";
  if (successMessage) successMessage.innerText = "Rs. " + formatCurrency(amount) + " has been " + 
    (type === "Deposit" ? "deposited" : "withdrawn") + " successfully";
  if (refId) refId.innerText = "#" + generateRefId();
  if (recTime) recTime.innerText = new Date().toLocaleString();

  playSuccessSound();
  showScreen("success-screen");
}

// Finish Transaction
function finishTransaction(): void {
  currentTransaction = null;
  backToMenu();
}

// Show Statement
function showStatement(): void {
  let statementList = document.getElementById("statementList");
  if (!statementList) return;

  statementList.innerHTML = "";

  if (transactionHistory.length === 0) {
    statementList.innerHTML = '<p class="no-transactions">No transactions yet</p>';
  } else {
    transactionHistory.forEach(transaction => {
      let item = document.createElement("div");
      item.className = "statement-item";
      let isCredit = transaction.type === "Deposit";
      
      item.innerHTML = `
        <div>
          <div class="statement-type">${transaction.type}</div>
          <div style="color: #64748b; font-size: 11px;">${transaction.date}</div>
        </div>
        <div class="statement-amount ${isCredit ? 'credit' : 'debit'}">
          ${isCredit ? '+' : '-'} Rs. ${formatCurrency(transaction.amount)}
        </div>
      `;
      statementList.appendChild(item);
    });
  }

  showScreen("statement-screen");
}

// Change PIN
function changePinConfirm(): void {
  let oldPin = Number((document.getElementById("oldPin") as HTMLInputElement).value);
  let newPin = Number((document.getElementById("newPin") as HTMLInputElement).value);
  let confirmPin = Number((document.getElementById("confirmPin") as HTMLInputElement).value);
  let error = document.getElementById("changePinError") as HTMLElement;

  error.innerText = "";

  if (oldPin !== correctPin) {
    error.innerText = "❌ Current PIN is incorrect";
    return;
  }

  if (newPin < 1000 || newPin > 9999) {
    error.innerText = "❌ New PIN must be 4 digits";
    return;
  }

  if (newPin !== confirmPin) {
    error.innerText = "❌ PINs do not match";
    return;
  }

  correctPin = newPin;
  error.style.color = "#10b981";
  error.style.border = "1px solid #10b981";
  error.innerText = "✓ PIN changed successfully";
  
  setTimeout(() => {
    backToMenu();
  }, 1500);
}

// Set Amount
function setAmount(elementId: string, amount: number): void {
  let element = document.getElementById(elementId) as HTMLInputElement;
  if (element) {
    element.value = String(amount);
  }
}

// Clear Errors
function clearErrors(): void {
  let errors = document.querySelectorAll(".error-message");
  errors.forEach(error => {
    (error as HTMLElement).innerText = "";
  });
}

// Format Currency
function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Generate Reference ID
function generateRefId(): string {
  return String(Math.random()).substring(2, 8);
}

// Play Success Sound
function playSuccessSound(): void {
  let audio = document.getElementById("successSound") as HTMLAudioElement;
  if (audio) {
    audio.play().catch(() => {});
  }
}

// Exit ATM
function exitATM(): void {
  currentTransaction = null;
  transactionHistory = [];
  showScreen("welcome-screen");
}