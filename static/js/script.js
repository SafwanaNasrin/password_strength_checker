
// ==========================================
// PASSGUARD PASSWORD SECURITY PLATFORM
// ==========================================

"use strict";

// HTML Elements

const password = document.getElementById("password");
const toggle = document.getElementById("toggle");
const strengthBar = document.getElementById("strength-bar");
const strengthText = document.getElementById("strength-text");
const suggestions = document.getElementById("suggestions");

const checkButton = document.getElementById("check-button");
const breachResult = document.getElementById("breach-result");

const lengthSlider = document.getElementById("length");
const lengthValue = document.getElementById("length-value");

const generated = document.getElementById("generated");
const generateButton = document.getElementById("generate-button");
const copyButton = document.getElementById("copy-button");

const generatorMessage = document.getElementById("generator-message");

let commonPasswords = new Set([
    "password",
    "password123",
    "123456",
    "123456789",
    "qwerty",
    "admin",
    "admin123"
]);

let passwordVersion = 0;


// ==========================================
// 1. LOAD COMMON PASSWORD DATABASE
// ==========================================

async function loadCommonPasswords() {

    try {

        const response = await fetch("/api/common-passwords");

        if (!response.ok) {
            throw new Error("Database unavailable");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid database");
        }

        data.forEach(item => {
            commonPasswords.add(
                String(item).trim().toLowerCase()
            );
        });

        analyzePassword();

    } catch (error) {

        console.warn("Using built-in common password list.");

    }

}

loadCommonPasswords();


// ==========================================
// 2. SHOW / HIDE PASSWORD
// ==========================================

toggle.addEventListener("click", function () {

    if (password.type === "password") {

        password.type = "text";
        toggle.textContent = "Hide";

    } else {

        password.type = "password";
        toggle.textContent = "Show";

    }

});


// ==========================================
// 3. PASSWORD STRENGTH ANALYSIS
// ==========================================

function analyzePassword() {

    const value = password.value;

    let score = 0;
    let tips = [];

    suggestions.replaceChildren();
    strengthBar.className = "";

    if (!value) {

        strengthBar.value = 0;
        strengthText.textContent =
            "Enter a password to begin.";

        return;

    }

    // Password Length

    if (value.length >= 12) {
        score += 30;
    } else {
        tips.push("Use at least 12 characters, preferably 16 or more.");
    }

    if (value.length >= 16) {
        score += 20;
    }

    // Lowercase

    if (/[a-z]/.test(value)) {
        score += 10;
    } else {
        tips.push("Consider adding lowercase letters.");
    }

    // Uppercase

    if (/[A-Z]/.test(value)) {
        score += 10;
    } else {
        tips.push("Consider adding uppercase letters.");
    }

    // Numbers

    if (/[0-9]/.test(value)) {
        score += 10;
    } else {
        tips.push("Consider adding numbers.");
    }

    // Special Characters

    if (/[^a-zA-Z0-9\s]/.test(value)) {
        score += 20;
    } else {
        tips.push("Consider adding special characters.");
    }

    // Common Password Detection

    if (commonPasswords.has(value.toLowerCase())) {

        score = Math.min(score, 10);

        tips.push(
            "This is a commonly used password. Choose a different one."
        );

    }

    // Repeated Characters

    if (/(.)\1{2,}/.test(value)) {

        score -= 15;

        tips.push("Avoid repeated characters.");

    }

    // Predictable Patterns

    if (/1234|abcd|qwerty|password/i.test(value)) {

        score -= 25;

        tips.push("Avoid predictable password patterns.");

    }

    // Short Password Limit

    if (value.length < 8) {
        score = Math.min(score, 20);
    }

    score = Math.max(0, Math.min(score, 100));

    strengthBar.value = score;

    // Strength Classification

    if (score < 30) {

        strengthText.textContent =
            `Very Weak - ${score}/100`;

        strengthBar.className = "weak";

    } else if (score < 50) {

        strengthText.textContent =
            `Weak - ${score}/100`;

        strengthBar.className = "weak";

    } else if (score < 75) {

        strengthText.textContent =
            `Moderate - ${score}/100`;

        strengthBar.className = "medium";

    } else if (score < 90) {

        strengthText.textContent =
            `Strong - ${score}/100`;

        strengthBar.className = "strong";

    } else {

        strengthText.textContent =
            `Very Strong - ${score}/100`;

        strengthBar.className = "strong";

    }

    // Display Suggestions

    if (tips.length === 0) {

        tips.push(
            "Good password characteristics. Use a unique password and check for breaches."
        );

    }

    tips.forEach(function (tip) {

        const li = document.createElement("li");

        li.textContent = tip;

        suggestions.appendChild(li);

    });

}

password.addEventListener("input", function () {

    passwordVersion++;

    breachResult.textContent = "";
    breachResult.className = "";

    analyzePassword();

});


// ==========================================
// 4. SHA-1 HASH GENERATION
// ==========================================

async function sha1Hash(value) {

    const encoder = new TextEncoder();

    const data = encoder.encode(value);

    const hashBuffer = await crypto.subtle.digest(
        "SHA-1",
        data
    );

    const hashArray = Array.from(
        new Uint8Array(hashBuffer)
    );

    return hashArray.map(byte =>

        byte.toString(16).padStart(2, "0")

    ).join("").toUpperCase();

}


// ==========================================
// 5. HAVE I BEEN PWNED BREACH CHECK
// ==========================================

checkButton.addEventListener("click", async function () {

    const value = password.value;
    const version = passwordVersion;

    if (!value) {

        breachResult.className = "warning";

        breachResult.textContent =
            "Please enter a password first.";

        return;

    }

    checkButton.disabled = true;

    checkButton.textContent = "Checking...";

    breachResult.className = "warning";

    breachResult.textContent =
        "Searching known password breaches...";

    try {

        // Generate hash locally

        const hash = await sha1Hash(value);

        // Split hash

        const prefix = hash.substring(0, 5);

        const suffix = hash.substring(5);

        // Send only first five hash characters

        const response = await fetch(
            `/api/breach/${prefix}`
        );

        if (!response.ok) {

            throw new Error("Breach service unavailable");

        }

        const result = await response.text();

        const lines = result.split(/\r?\n/);

        let breachCount = 0;
        let validRows = 0;

        for (const line of lines) {

            const match = line.trim().match(
                /^([A-F0-9]{35}):(\d+)$/i
            );

            if (!match) {
                continue;
            }

            validRows++;

            if (match[1].toUpperCase() === suffix) {

                breachCount = Number(match[2]);

            }

        }

        if (validRows === 0) {
            throw new Error("Invalid API response");
        }

        // Ignore results if password changed

        if (version !== passwordVersion) {
            return;
        }

        // Display Result

        if (breachCount > 0) {

            breachResult.className = "danger";

            breachResult.textContent =
                `WARNING! This password appeared ${breachCount.toLocaleString()} times in the breach database. Do not use this password.`;

        } else {

            breachResult.className = "success";

            breachResult.textContent =
                "No match found in known password breaches. This does not guarantee that the password is safe.";

        }

    } catch (error) {

        if (version === passwordVersion) {

            breachResult.className = "warning";

            breachResult.textContent =
                "Unable to check breaches. Check your internet connection and try again.";

        }

    } finally {

        checkButton.disabled = false;

        checkButton.textContent =
            "Check Password Breach";

    }

});


// ==========================================
// 6. PASSWORD LENGTH SLIDER
// ==========================================

lengthSlider.addEventListener("input", function () {

    lengthValue.textContent = lengthSlider.value;

});


// ==========================================
// 7. CRYPTOGRAPHIC RANDOM NUMBER
// ==========================================

function secureRandom(max) {

    const array = new Uint32Array(1);

    const limit =
        Math.floor(4294967296 / max) * max;

    do {

        crypto.getRandomValues(array);

    } while (array[0] >= limit);

    return array[0] % max;

}


// ==========================================
// 8. SECURE PASSWORD GENERATOR
// ==========================================

generateButton.addEventListener("click", function () {

    const length = Number(lengthSlider.value);

    const groups = [];

    if (document.getElementById("upper").checked) {

        groups.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");

    }

    if (document.getElementById("lower").checked) {

        groups.push("abcdefghijklmnopqrstuvwxyz");

    }

    if (document.getElementById("numbers").checked) {

        groups.push("0123456789");

    }

    if (document.getElementById("symbols").checked) {

        groups.push("!@#$%^&*()_+-=[]{};:,.?");

    }

    if (groups.length === 0) {

        generated.value = "";

        generatorMessage.textContent =
            "Select at least one character type.";

        return;

    }

    const characters = groups.join("");

    let result = [];

    // Include every selected character type

    for (const group of groups) {

        result.push(
            group[secureRandom(group.length)]
        );

    }

    // Fill remaining password length

    while (result.length < length) {

        result.push(
            characters[secureRandom(characters.length)]
        );

    }

    // Secure Fisher-Yates shuffle

    for (let i = result.length - 1; i > 0; i--) {

        const j = secureRandom(i + 1);

        [result[i], result[j]] =
            [result[j], result[i]];

    }

    generated.value = result.join("");

    generatorMessage.textContent =
        "Random password generated successfully!";

});


// ==========================================
// 9. COPY PASSWORD
// ==========================================

copyButton.addEventListener("click", async function () {

    if (!generated.value) {

        generatorMessage.textContent =
            "Generate a password first.";

        return;

    }

    try {

        await navigator.clipboard.writeText(
            generated.value
        );

        generatorMessage.textContent =
            "Password copied to clipboard!";

    } catch (error) {

        generated.select();

        generatorMessage.textContent =
            "Press Ctrl + C to copy the password.";

    }

});
