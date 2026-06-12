function normalizeDigits(value: string | undefined | null): string {
  return typeof value === 'string' ? value.replace(/\D/g, '') : '';
}

export function isValidCPF(cpf: string | undefined | null): boolean {
  if (!cpf) {
    return false;
  }

  const cleaned = normalizeDigits(cpf);

  if (cleaned.length !== 11 || /^(\d)\1{10}$/.test(cleaned)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(cleaned.charAt(i)) * (10 - i);
  }

  let digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  if (Number(cleaned.charAt(9)) !== digit) {
    return false;
  }

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(cleaned.charAt(i)) * (11 - i);
  }

  digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  return Number(cleaned.charAt(10)) === digit;
}

export function isValidCNPJ(cnpj: string | undefined | null): boolean {
  if (!cnpj) {
    return false;
  }

  const cleaned = normalizeDigits(cnpj);

  if (cleaned.length !== 14 || /^(\d)\1{13}$/.test(cleaned)) {
    return false;
  }

  let sum = 0;
  let multiplier = 5;

  for (let i = 0; i < 12; i += 1) {
    sum += Number(cleaned.charAt(i)) * (multiplier === 0 ? 2 : multiplier);
    multiplier -= 1;
    if (multiplier === 1) {
      multiplier = 9;
    }
  }

  let digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  if (Number(cleaned.charAt(12)) !== digit) {
    return false;
  }

  sum = 0;
  multiplier = 6;

  for (let i = 0; i < 13; i += 1) {
    sum += Number(cleaned.charAt(i)) * (multiplier === 0 ? 2 : multiplier);
    multiplier -= 1;
    if (multiplier === 1) {
      multiplier = 9;
    }
  }

  digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  return Number(cleaned.charAt(13)) === digit;
}

export function isValidCpfCnpj(value: string | undefined | null): boolean {
  const cleaned = normalizeDigits(value);

  if (cleaned.length === 11) {
    return isValidCPF(cleaned);
  }

  if (cleaned.length === 14) {
    return isValidCNPJ(cleaned);
  }

  return false;
}
