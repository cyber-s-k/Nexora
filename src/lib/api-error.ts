import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError } from "./auth";

export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json(
      { error: error.message || "Требуется авторизация" },
      { status: 401 }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Ошибка валидации входных данных",
        issues: error.issues,
      },
      { status: 400 }
    );
  }

  console.error("[NEXORA API Error]:", error);
  const message =
    error instanceof Error ? error.message : "Внутренняя ошибка сервера";
  return NextResponse.json({ error: message }, { status: 500 });
}
