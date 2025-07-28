const fs = require('fs');
const readline = require('readline');
const bigInt = require('big-integer');

class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

function parseJsonAndGetPoints(jsonString) {
    const root = JSON.parse(jsonString);
    const keys = root.keys;
    const k = keys.k;

    const allPoints = [];

    for (const key in root) {
        if (key === 'keys') continue;
        try {
            const obj = root[key];
            const base = parseInt(obj.base);
            const valueStr = obj.value;

            const x = bigInt(key);
            const y = bigInt(valueStr, base);
            allPoints.push(new Point(x, y));
        } catch (err) {
            console.error(`Skipping invalid or corrupted key: ${key}`);
        }
    }

    if (allPoints.length < k) {
        throw new Error("Not enough valid points to reconstruct the secret.");
    }

    allPoints.sort((a, b) => a.x.compare(b.x));
    return allPoints.slice(0, k); // take first k
}

function lagrangeInterpolationAtZero(points) {
    let result = bigInt.zero;

    for (let j = 0; j < points.length; j++) {
        const xj = points[j].x;
        const yj = points[j].y;

        let numerator = bigInt.one;
        let denominator = bigInt.one;

        for (let i = 0; i < points.length; i++) {
            if (i === j) continue;

            const xi = points[i].x;
            numerator = numerator.multiply(xi.negate());
            denominator = denominator.multiply(xj.subtract(xi));
        }

        const term = yj.multiply(numerator).divide(denominator);
        result = result.add(term);
    }

    return result;
}

async function main() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.question('Enter path to JSON file: ', (path) => {
        try {
            const jsonInput = fs.readFileSync(path, 'utf8');
            const selectedPoints = parseJsonAndGetPoints(jsonInput);
            const secret = lagrangeInterpolationAtZero(selectedPoints);

            console.log(`Reconstructed Secret (c) = ${secret.toString()}`);
        } catch (e) {
            console.error(`Error: ${e.message}`);
        } finally {
            rl.close();
        }
    });
}

main();
