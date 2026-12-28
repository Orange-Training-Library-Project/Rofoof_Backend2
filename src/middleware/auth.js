const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  // 1. جيب الهيدر: "Bearer eyJhbGci..."
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  // 2. افصل التوكن عن كلمة Bearer
  const token = header.split(" ")[1];

  try {
    // 3. تأكد من التوقيع والمدة
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // 4. احفظ بيانات المستخدم عشان الـ route يستخدمها
    req.user = { userId: payload.userId, username: payload.username };
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired" });
    }
    return res.status(401).json({ error: "Invalid token" });
  }
}

module.exports = requireAuth;
