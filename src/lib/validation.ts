import { z } from "zod";
import { PASSWORD_MIN_LENGTH, isPasswordPolicyCompliant } from "@/lib/passwordStrength";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "メールアドレスを入力してください")
  .email("メールアドレスの形式が正しくありません");

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `パスワードは${PASSWORD_MIN_LENGTH}文字以上で入力してください`)
  .refine(
    isPasswordPolicyCompliant,
    "パスワードは英大文字・英小文字・数字・記号のうち2種類以上を組み合わせてください"
  );

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "パスワードを入力してください"),
  rememberMe: z.boolean().optional().default(false),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "パスワードを入力してください"),
});
