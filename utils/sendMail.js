const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendOTPEmail = async (to, otp) => {
  const mailOptions = {
    from: `"Matrimony App" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Verify Your Email - OTP",
    html: `<h2>Your OTP is: ${otp}</h2><p>Expires in 5 minutes.</p>`
  };
  await transporter.sendMail(mailOptions);
};
