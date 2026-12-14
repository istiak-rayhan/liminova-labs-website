import nodemailer from "nodemailer";
import { site } from "@/data/site";

/** True when the mail account is set in the environment. */
export function mailConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

export function getTransport() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

/** "Liminova Labs <address>" so replies and inbox lists show the studio name. */
export function fromAddress() {
  return `${site.name} <${process.env.EMAIL_USER}>`;
}
