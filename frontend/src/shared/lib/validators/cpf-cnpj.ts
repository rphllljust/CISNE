/**
 * Validadores de CPF e CNPJ
 * Implementa o algoritmo oficial de verificação de dígito
 */

function normalizeDigits(value: string | undefined | null): string {
  return typeof value === 'string' ? value.replace(/\D/g, '') : '';
}

export function isValidCPF(cpf: string | undefined | null): boolean {
  if (!cpf) {
    return false;
  }

  const cleaned = cpf.replace(/\D/g, '');

  if (cleaned.length !== 11) {
    return false;
  }

  // Rejeitar CPF com todos os dígitos iguais
  if (/^(\d)\1{10}$/.test(cleaned)) {
    return false;
  }

  // Verificar primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i), 10) * (10 - i);
  }

  let digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  if (parseInt(cleaned.charAt(9), 10) !== digit) {
    return false;
  }

  // Verificar segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i), 10) * (11 - i);
  }

  digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  return parseInt(cleaned.charAt(10), 10) === digit;
}

export function isValidCNPJ(cnpj: string | undefined | null): boolean {
  if (!cnpj) {
    return false;
  }

  const cleaned = cnpj.replace(/\D/g, '');

  if (cleaned.length !== 14) {
    return false;
  }

  // Rejeitar CNPJ com todos os dígitos iguais
  if (/^(\d)\1{13}$/.test(cleaned)) {
    return false;
  }

  // Verificar primeiro dígito verificador
  let sum = 0;
  let multiplier = 5;

  for (let i = 0; i < 12; i++) {
    sum += parseInt(cleaned.charAt(i), 10) * (multiplier === 0 ? 2 : multiplier);
    multiplier -= 1;
    if (multiplier === 1) {
      multiplier = 9;
    }
  }

  let digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  if (parseInt(cleaned.charAt(12), 10) !== digit) {
    return false;
  }

  // Verificar segundo dígito verificador
  sum = 0;
  multiplier = 6;

  for (let i = 0; i < 13; i++) {
    sum += parseInt(cleaned.charAt(i), 10) * (multiplier === 0 ? 2 : multiplier);
    multiplier -= 1;
    if (multiplier === 1) {
      multiplier = 9;
    }
  }

  digit = 11 - (sum % 11);
  if (digit > 9) {
    digit = 0;
  }

  return parseInt(cleaned.charAt(13), 10) === digit;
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

export function formatCpf(cpf: string | undefined | null): string {
  if (!cpf) {
    return '';
  }

  const cleaned = cpf.replace(/\D/g, '');
  if (cleaned.length !== 11) {
    return cleaned;
  }
  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export function formatCnpj(cnpj: string | undefined | null): string {
  if (!cnpj) {
    return '';
  }

  const cleaned = cnpj.replace(/\D/g, '');
  if (cleaned.length !== 14) {
    return cleaned;
  }
  return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

export function formatCpfCnpj(value: string | undefined | null): string {
  const cleaned = normalizeDigits(value);

  if (cleaned.length === 11) {
    return formatCpf(value);
  }
  if (cleaned.length === 14) {
    return formatCnpj(value);
  }

  return typeof value === 'string' ? value : '';
}
