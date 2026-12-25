const crypto = require("crypto");

module.exports.isRazorpayConfigured = () =>
    Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

module.exports.createRazorpayOrder = async ({ amountInRupees, receipt, notes = {} }) => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error("Razorpay test keys are not configured in .env");
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const amount = Math.round(Number(amountInRupees) * 100); // paise

    const response = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            amount,
            currency: "INR",
            receipt: String(receipt).slice(0, 40),
            notes,
        }),
        signal: AbortSignal.timeout(10000),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const msg = (data && data.error && data.error.description) || "Failed to create Razorpay order";
        throw new Error(msg);
    }

    return data;
};

module.exports.verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret || !orderId || !paymentId || !signature) return false;

    const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(String(signature), "utf8");
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
};
