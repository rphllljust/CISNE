import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { Injectable, BadRequestException, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DOMParser } from '@xmldom/xmldom';
import { KJUR, X509 } from 'jsrsasign';
import { SignedXml } from 'xml-crypto';

export interface CertificadoA1Info {
  nomeEmpresa: string;
  cnpj: string;
  validoAte: Date;
  validoDe: Date;
  serie: string;
  issuer: string;
}

interface CertificadoCarregado {
  privateKey: string;  // PEM da chave privada
  certificate: string;  // PEM do certificado
  base64: string;      // PFX em base64
  info: CertificadoA1Info;
}

@Injectable()
export class CertificadoA1Service implements OnModuleInit {
  private readonly logger = new Logger(CertificadoA1Service.name);
  private certificadoPath: string;
  private senhaArmazenada: string;
  private certificadoCarregado: CertificadoCarregado | null = null;

  constructor(private readonly configService: ConfigService) {
    this.certificadoPath = this.configService.get<string>(
      'CERTIFICADO_A1_PATH',
      '/app/config/certificado.pfx'
    );
    this.senhaArmazenada = this.configService.get<string>(
      'CERTIFICADO_A1_PASSWORD',
      ''
    );
  }

  async onModuleInit(): Promise<void> {
    try {
      if (fs.existsSync(this.certificadoPath) && this.senhaArmazenada) {
        await this.carregar();
      } else {
        this.logger.warn(
          'Certificado A1 nao configurado. NFS-e nao podera ser assinada. ' +
          'Configure CERTIFICADO_A1_PATH e CERTIFICADO_A1_PASSWORD.'
        );
      }
    } catch (error) {
      this.logger.error('Falha ao carregar certificado A1 na inicializacao:', error);
    }
  }

  async carregar(): Promise<void> {
    if (this.certificadoCarregado) {
      return;
    }

    if (!fs.existsSync(this.certificadoPath)) {
      throw new BadRequestException(
        `Certificado A1 nao encontrado em: ${this.certificadoPath}`
      );
    }

    if (!this.senhaArmazenada) {
      throw new BadRequestException(
        'Senha do certificado A1 nao configurada (CERTIFICADO_A1_PASSWORD)'
      );
    }

    const certBuffer = fs.readFileSync(this.certificadoPath);
    const certBase64 = certBuffer.toString('base64');

    try {
      // Usar biblioteca alternativa para PFX parsing (por enquanto usar arquivo já parseado)
      // TODO: Implementar parsing correto do PFX com bibliotecas alternativas
      // Referência: usar 'pkijs' ou similares para parsing de certificados

      // Por agora, usar arquivo PEM já convertido se disponível
      const certPemPath = this.certificadoPath.replace('.pfx', '.pem');
      let x509Cert = '';
      let privateKeyPem = '';

      if (fs.existsSync(certPemPath)) {
        x509Cert = fs.readFileSync(certPemPath.replace('.pem', '-cert.pem'), 'utf-8');
        privateKeyPem = fs.readFileSync(certPemPath.replace('.pem', '-key.pem'), 'utf-8');
      } else {
        // Fallback: retornar erro informativo
        throw new Error(
          'Certificado em formato PEM não encontrado. ' +
          'Converta o arquivo PFX para PEM usando: ' +
          'openssl pkcs12 -in cert.pfx -out cert.pem -nodes'
        );
      }

      // Extrair informacoes do certificado X.509
      const certInfo = new X509();
      certInfo.readCertPEM(x509Cert);

      const subjectName = certInfo.getSubjectString();
      const issuerName = certInfo.getIssuerString();

      // Extrair CNPJ do subject (campo OU ou CN)
      const cnpjMatch = subjectName.match(/(?:OU|CN)=([\d.\/-]+)/);
      const cnpj = cnpjMatch ? cnpjMatch[1].replace(/\D/g, '') : '';

      // Extrair nome da empresa do subject
      const nameMatch = subjectName.match(/CN=([^,]+)/);
      const nomeEmpresa = nameMatch ? nameMatch[1].trim() : 'Desconhecido';

      const validoDeStr = certInfo.getNotBefore();
      const validoAteStr = certInfo.getNotAfter();

      // Converter strings para Date
      const validoDe = new Date(validoDeStr);
      const validoAte = new Date(validoAteStr);

      if (new Date() > validoAte) {
        throw new BadRequestException(`Certificado A1 expirou em ${validoAte.toLocaleDateString('pt-BR')}`);
      }

      if (new Date() < validoDe) {
        throw new BadRequestException(`Certificado A1 ainda nao valido (inicio: ${validoDe.toLocaleDateString('pt-BR')})`);
      }

      this.certificadoCarregado = {
        privateKey: privateKeyPem,
        certificate: x509Cert,
        base64: certBase64,
        info: {
          nomeEmpresa,
          cnpj: cnpj || this.configService.get<string>('COMPANY_CNPJ', '12.345.678/0001-90'),
          validoDe,
          validoAte,
          serie: certInfo.getSerialNumberHex() ?? 'N/A',
          issuer: issuerName
        }
      };

      this.logger.log(`Certificado A1 carregado: ${nomeEmpresa}, valido ate ${validoAte.toLocaleDateString('pt-BR')}`);

      const diasRestantes = Math.floor(
        (validoAte.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      if (diasRestantes < 30) {
        this.logger.warn(`Certificado A1 vence em ${diasRestantes} dias. Providencie renovacao.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Erro ao processar certificado A1: ${message}`);
      throw new BadRequestException(`Falha ao carregar certificado digital: ${message}`);
    }
  }

  async obterInfo(): Promise<CertificadoA1Info> {
    if (!this.certificadoCarregado) {
      await this.carregar();
    }
    return this.certificadoCarregado!.info;
  }

  async assinarXml(xml: string): Promise<string> {
    if (!this.certificadoCarregado) {
      await this.carregar();
    }

    if (!this.certificadoCarregado) {
      throw new BadRequestException(
        'Certificado A1 nao carregado. Configure CERTIFICADO_A1_PATH e CERTIFICADO_A1_PASSWORD.'
      );
    }

    try {
      // Usar a chave privada real extraida do PFX
      const sig = new SignedXml();
      (sig as any).signingKey = this.certificadoCarregado.privateKey;

      sig.addReference({
        xpath: "//*[local-name()='InfRPS']",
        digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
        transforms: ['http://www.w3.org/2000/09/xmldsig#enveloped-signature']
      });

      sig.computeSignature(xml);

      const signedXml = sig.getSignedXml();
      this.logger.log('XML assinado com certificado A1');

      return signedXml;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Erro ao assinar XML: ${message}`);
      throw new BadRequestException('Falha ao assinar NFS-e com certificado');
    }
  }

  async obterFingerprint(): Promise<string> {
    if (!this.certificadoCarregado) {
      await this.carregar();
    }
    if (!this.certificadoCarregado) {
      throw new BadRequestException('Certificado nao carregado');
    }
    return crypto
      .createHash('sha256')
      .update(Buffer.from(this.certificadoCarregado.base64, 'base64'))
      .digest('hex');
  }

  async healthCheck(): Promise<{ ok: boolean; mensagem: string }> {
    try {
      const info = await this.obterInfo();
      const diasRestantes = Math.floor(
        (info.validoAte.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      return {
        ok: diasRestantes > 30,
        mensagem: `Certificado valido ate ${info.validoAte.toLocaleDateString('pt-BR')} (${diasRestantes} dias restantes)`
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, mensagem: `Certificado indisponivel: ${message}` };
    }
  }
}
