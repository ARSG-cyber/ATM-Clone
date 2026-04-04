// Account Data
var balance = 5000;
var correctPin = 1234;
var pinAttempts = 3;
var transactionHistory = [];
var currentTransaction = null;
// Initialize
window.addEventListener('DOMContentLoaded', function () {
    updateClock();
    setInterval(updateClock, 1000);
});
// Update Clock
function updateClock() {
    var now = new Date();
    var hours = ("0" + now.getHours()).slice(-2);
    var minutes = ("0" + now.getMinutes()).slice(-2);
    var clockElement = document.getElementById("clock");
    if (clockElement) {
        clockElement.innerText = hours + ":" + minutes;
    }
}
// Change screens
function showScreen(id) {
    var screens = document.querySelectorAll(".screen-page");
    screens.forEach(function (screen) {
        screen.classList.remove("active");
    });
    var element = document.getElementById(id);
    if (element) {
        element.classList.add("active");
    }
}
// Navigation
function goToPin() {
    pinAttempts = 3;
    updatePinAttempts();
    document.getElementById("pinInput").value = "";
    showScreen("pin-screen");
    setTimeout(function () {
        document.getElementById("pinInput").focus();
    }, 100);
}
function goToWelcome() {
    showScreen("welcome-screen");
}
function backToMenu() {
    clearErrors();
    document.getElementById("depositAmount").value = "";
    document.getElementById("withdrawAmount").value = "";
    showScreen("menu-screen");
}
function goToDeposit() {
    clearErrors();
    showScreen("deposit-screen");
}
function goToWithdraw() {
    clearErrors();
    var balanceDisplay = document.getElementById("currentBalance");
    if (balanceDisplay) {
        balanceDisplay.innerText = "Available Balance: Rs. " + formatCurrency(balance);
    }
    showScreen("withdraw-screen");
}
function changePin() {
    document.getElementById("oldPin").value = "";
    document.getElementById("newPin").value = "";
    document.getElementById("confirmPin").value = "";
    document.getElementById("changePinError").innerText = "";
    showScreen("changepin-screen");
}
// PIN Verification
function verifyPin() {
    var pin = Number(document.getElementById("pinInput").value);
    var error = document.getElementById("pinError");
    error.innerText = "";
    if (pin === correctPin) {
        error.innerText = "";
        pinAttempts = 3;
        var greeting = document.getElementById("userGreeting");
        if (greeting) {
            greeting.innerText = "Welcome at " + new Date().toLocaleTimeString();
        }
        showScreen("menu-screen");
    }
    else {
        pinAttempts--;
        updatePinAttempts();
        error.innerText = "❌ Wrong PIN! Attempts remaining: " + pinAttempts;
        if (pinAttempts <= 0) {
            error.innerText = "🔒 Card blocked. Too many attempts!";
            setTimeout(function () {
                showScreen("welcome-screen");
            }, 2000);
        }
    }
}
function updatePinAttempts() {
    var attemptsDisplay = document.getElementById("pinAttempts");
    if (attemptsDisplay) {
        if (pinAttempts > 0) {
            attemptsDisplay.innerText = "Attempts remaining: " + pinAttempts;
        }
    }
}
// Balance
function showBalance() {
    var balanceDisplay = document.getElementById("balanceDisplay");
    if (balanceDisplay) {
        balanceDisplay.innerText = "Rs. " + formatCurrency(balance);
    }
    var timeDisplay = document.getElementById("balanceTime");
    if (timeDisplay) {
        timeDisplay.innerText = "As on " + new Date().toLocaleString();
    }
    showScreen("balance-screen");
}
// Deposit Money
function depositMoney() {
    var amount = Number(document.getElementById("depositAmount").value);
    var error = document.getElementById("depositError");
    if (!error)
        return;
    error.innerText = "";
    if (amount < 100) {
        error.innerText = "Minimum deposit amount is Rs. 100";
        return;
    }
    if (amount > 50000) {
        error.innerText = "Maximum deposit limit is Rs. 50,000";
        return;
    }
    currentTransaction = { type: "Deposit", amount: amount };
    showConfirmation("Deposit", amount, balance + amount);
}
// Withdraw Money
function withdrawMoney() {
    var amount = Number(document.getElementById("withdrawAmount").value);
    var error = document.getElementById("withdrawError");
    if (!error)
        return;
    error.innerText = "";
    if (amount < 100) {
        error.innerText = "Minimum withdrawal amount is Rs. 100";
        return;
    }
    if (amount > balance) {
        error.innerText = "❌ Insufficient balance available";
        return;
    }
    currentTransaction = { type: "Withdraw", amount: amount };
    showConfirmation("Withdraw", amount, balance - amount);
}
// Show Confirmation
function showConfirmation(type, amount, newBalance) {
    var confirmTitle = document.getElementById("confirmTitle");
    var confirmType = document.getElementById("confirmType");
    var confirmAmount = document.getElementById("confirmAmount");
    var confirmTime = document.getElementById("confirmTime");
    var confirmBalance = document.getElementById("confirmBalance");
    if (confirmTitle)
        confirmTitle.innerText = "Confirm " + type;
    if (confirmType)
        confirmType.innerText = type;
    if (confirmAmount)
        confirmAmount.innerText = "Rs. " + formatCurrency(amount);
    if (confirmTime)
        confirmTime.innerText = new Date().toLocaleString();
    if (confirmBalance)
        confirmBalance.innerText = "Rs. " + formatCurrency(newBalance);
    showScreen("confirmation-screen");
}
// Confirm Transaction
function confirmTransaction() {
    if (!currentTransaction)
        return;
    if (currentTransaction.type === "Deposit") {
        balance += currentTransaction.amount;
    }
    else if (currentTransaction.type === "Withdraw") {
        balance -= currentTransaction.amount;
    }
    addTransactionToHistory(currentTransaction.type, currentTransaction.amount);
    showSuccessScreen(currentTransaction.type, currentTransaction.amount);
}
// Cancel Transaction
function cancelTransaction() {
    currentTransaction = null;
    backToMenu();
}
// Add to History
function addTransactionToHistory(type, amount) {
    var transaction = {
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
function showSuccessScreen(type, amount) {
    var successTitle = document.getElementById("successTitle");
    var successMessage = document.getElementById("successMessage");
    var refId = document.getElementById("refId");
    var recTime = document.getElementById("recTime");
    if (successTitle)
        successTitle.innerText = type + " Successful ✓";
    if (successMessage)
        successMessage.innerText = "Rs. " + formatCurrency(amount) + " has been " +
            (type === "Deposit" ? "deposited" : "withdrawn") + " successfully";
    if (refId)
        refId.innerText = "#" + generateRefId();
    if (recTime)
        recTime.innerText = new Date().toLocaleString();
    playSuccessSound();
    showScreen("success-screen");
}
// Finish Transaction
function finishTransaction() {
    currentTransaction = null;
    backToMenu();
}
// Show Statement
function showStatement() {
    var statementList = document.getElementById("statementList");
    if (!statementList)
        return;
    statementList.innerHTML = "";
    if (transactionHistory.length === 0) {
        statementList.innerHTML = '<p class="no-transactions">No transactions yet</p>';
    }
    else {
        transactionHistory.forEach(function (transaction) {
            var item = document.createElement("div");
            item.className = "statement-item";
            var isCredit = transaction.type === "Deposit";
            item.innerHTML = "\n        <div>\n          <div class=\"statement-type\">".concat(transaction.type, "</div>\n          <div style=\"color: #64748b; font-size: 11px;\">").concat(transaction.date, "</div>\n        </div>\n        <div class=\"statement-amount ").concat(isCredit ? 'credit' : 'debit', "\">\n          ").concat(isCredit ? '+' : '-', " Rs. ").concat(formatCurrency(transaction.amount), "\n        </div>\n      ");
            statementList.appendChild(item);
        });
    }
    showScreen("statement-screen");
}
// Change PIN
function changePinConfirm() {
    var oldPin = Number(document.getElementById("oldPin").value);
    var newPin = Number(document.getElementById("newPin").value);
    var confirmPin = Number(document.getElementById("confirmPin").value);
    var error = document.getElementById("changePinError");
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
    setTimeout(function () {
        backToMenu();
    }, 1500);
}
// Set Amount
function setAmount(elementId, amount) {
    var element = document.getElementById(elementId);
    if (element) {
        element.value = String(amount);
    }
}
// Clear Errors
function clearErrors() {
    var errors = document.querySelectorAll(".error-message");
    errors.forEach(function (error) {
        error.innerText = "";
    });
}
// Format Currency
function formatCurrency(amount) {
    return amount.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// Generate Reference ID
function generateRefId() {
    return String(Math.random()).substring(2, 8);
}
// Play Success Sound
function playSuccessSound() {
    var audio = document.getElementById("successSound");
    if (audio) {
        audio.play().catch(function () { });
    }
}
// Exit ATM
function exitATM() {
    currentTransaction = null;
    transactionHistory = [];
    showScreen("welcome-screen");
}
