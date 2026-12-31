import { execSync } from "node:child_process";

const run = (cmd, extraEnv = {}) => {
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
};

// 1. Gera o Prisma Client (mesmo antes de a DATABASE_URL existir na Hostinger)
run("npx prisma generate", {
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "mysql://placeholder:placeholder@127.0.0.1:3306/placeholder",
});

// 2. Sincroniza tabelas e popula dados iniciais somente quando DATABASE_URL estiver configurada
if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0) {
  console.log("DATABASE_URL detectada: sincronizando banco e seed inicial...");
  run("npx prisma db push");
  run("npx tsx prisma/seed.ts --if-empty");
} else {
  console.log(
    "DATABASE_URL ainda não configurada: pulando sincronização do banco neste deploy."
  );
}

// 3. Compila o Next.js
run("npx next build");
