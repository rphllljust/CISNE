/**
 * Hook para máscaras de entrada de dados
 * Fornece funções formatadoras para CPF, CNPJ, moeda, datas, etc
 */

export function useMask() {
  const maskCpf = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 11);
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6) return cleaned.replace(/(\d{3})(\d+)/, '$1.$2');
    if (cleaned.length <= 9) return cleaned.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d+)/, '$1.$2.$3-$4');
  };

  const maskCnpj = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 14);
    if (cleaned.length <= 2) return cleaned;
    if (cleaned.length <= 5) return cleaned.replace(/(\d{2})(\d+)/, '$1.$2');
    if (cleaned.length <= 8) return cleaned.replace(/(\d{2})(\d{3})(\d+)/, '$1.$2.$3');
    if (cleaned.length <= 12) return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d+)/, '$1.$2.$3/$4');
    return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d+)/, '$1.$2.$3/$4-$5');
  };

  const maskCpfCnpj = (value: string): string => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 11) {
      return maskCpf(value);
    }
    return maskCnpj(value);
  };

  const maskCurrency = (value: string): string => {
    const cleaned = value.replace(/\D/g, '');
    const integerPart = cleaned.slice(0, -2) || '0';
    const decimalPart = cleaned.slice(-2).padStart(2, '0');

    const integerFormatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${integerFormatted},${decimalPart}`;
  };

  const maskPercentage = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 3);
    if (cleaned.length <= 2) return cleaned;
    return cleaned.slice(0, -2) + '.' + cleaned.slice(-2);
  };

  const maskCep = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 8);
    if (cleaned.length <= 5) return cleaned;
    return cleaned.replace(/(\d{5})(\d+)/, '$1-$2');
  };

  const maskPhone = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 11);
    if (cleaned.length <= 2) return cleaned;
    if (cleaned.length <= 7) return cleaned.replace(/(\d{2})(\d+)/, '($1) $2');
    return cleaned.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3');
  };

  const maskDate = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 8);
    if (cleaned.length <= 2) return cleaned;
    if (cleaned.length <= 4) return cleaned.replace(/(\d{2})(\d+)/, '$1/$2');
    return cleaned.replace(/(\d{2})(\d{2})(\d+)/, '$1/$2/$3');
  };

  const maskTime = (value: string): string => {
    const cleaned = value.replace(/\D/g, '').substring(0, 6);
    if (cleaned.length <= 2) return cleaned;
    if (cleaned.length <= 4) return cleaned.replace(/(\d{2})(\d+)/, '$1:$2');
    return cleaned.replace(/(\d{2})(\d{2})(\d+)/, '$1:$2:$3');
  };

  return {
    maskCpf,
    maskCnpj,
    maskCpfCnpj,
    maskCurrency,
    maskPercentage,
    maskCep,
    maskPhone,
    maskDate,
    maskTime,
  };
}
