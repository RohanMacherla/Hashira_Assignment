const readline = require('readline');

// Convert base string + value to BigInt
function decodeValue(baseStr, valueStr) {
    const base = BigInt(baseStr);
    let result = BigInt(0);
    for (let i = 0; i < valueStr.length; i++) {
        const digit = valueStr[i].toLowerCase();
        const digitValue = isNaN(digit) ? BigInt(digit.charCodeAt(0) - 87) : BigInt(digit);
        result = result * base + digitValue;
    }
    return result;
}

// Lagrange interpolation at x = 0
function lagrangeInterpolationAtZero(points) {
    let secret = BigInt(0);

    for (let i = 0; i < points.length; i++) {
        const [xi, yi] = points[i];
        let numerator = BigInt(1);
        let denominator = BigInt(1);

        for (let j = 0; j < points.length; j++) {
            if (i !== j) {
                const [xj] = points[j];
                numerator *= -BigInt(xj);
                denominator *= BigInt(xi - xj);
            }
        }

        const term = yi * numerator / denominator;
        secret += term;
    }

    return secret;
}

// Read JSON from stdin
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let inputLines = [];

console.log("Paste your JSON input and press Enter twice when done:");

rl.on('line', (line) => {
    if (line.trim() === '') {
        const jsonString = inputLines.join('\n');

        try {
            const data = JSON.parse(jsonString);
            processTestCase(data);
        } catch (err) {
            console.error("Invalid JSON input:", err.message);
        }

        rl.close();
    } else {
        inputLines.push(line);
    }
});

function processTestCase(data) {
    const k = data["keys"]["k"];
    const declaredN = data["keys"]["n"];
    const allPoints = [];

    // Collect all shares
    for (const key in data) {
        if (key === "keys") continue;
        const x = parseInt(key);
        const base = data[key]["base"];
        const value = data[key]["value"];

        try {
            const y = decodeValue(base, value);
            allPoints.push([x, y]);
        } catch (err) {
            console.warn(`Skipping invalid share x=${x}:`, err.message);
        }
    }

    // Check against declared n
    if (declaredN > Object.keys(data).length - 1) {
        console.log(`Declared n=${declaredN} is greater than actual shares provided.`);
        return;
    }

    // Ensure enough valid shares are available for Lagrange interpolation
    if (allPoints.length < k) {
        console.log(`Only ${allPoints.length} valid shares found, but k = ${k}.`);
        return;
    }

    const selectedPoints = allPoints.slice(0, k);
    const secret = lagrangeInterpolationAtZero(selectedPoints);
    console.log(`Recovered secret: ${secret.toString()}`);
}
