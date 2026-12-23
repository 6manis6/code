// Server only: tells the customer by email that their order moved on.
import nodemailer from "nodemailer";

export const STATUS_MESSAGES: Record<string, string> = {
  processing: "We are making your order now.",
  completed: "Your order is marked as delivered. Thank you!",
  cancelled: "Your order has been cancelled. Message us on WhatsApp if this is unexpected.",
};

// Never throws: a failed email must not fail the admin's update.
export async function notifyStatus(order: { customerEmail?: string; customerName: string; status: string; _id: unknown }) {
  const { SMTP_USER, SMTP_PASS } = process.env;
  const message = STATUS_MESSAGES[order.status];
  if (!message || !order.customerEmail || !SMTP_USER || !SMTP_PASS) return;
  try {
    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      })
      .sendMail({
        from: `Kurama Collections <${process.env.CONTACT_FROM_EMAIL || SMTP_USER}>`,
        to: order.customerEmail,
        subject: "Your Kurama order",
        text: `Hi ${order.customerName},\n\n${message}\n\nOrder ID: ${order._id}`,
      });
  } catch (error) {
    console.error("Status email failed:", error);
  }
}
