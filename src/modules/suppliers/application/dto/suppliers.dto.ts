import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  SupplierBankAccountType,
  SupplierContractStatus,
  SupplierDocumentStatus,
  SupplierDocumentType,
  SupplierHistoryActionType,
  SupplierOperationalLinkType,
  SupplierStatus
} from '@prisma/client';
import { Type , Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf
} from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class CreateSupplierDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  legalName?: string;

  @ApiProperty()
  @IsString()
  taxId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  personType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  municipalRegistration?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stateRegistration?: string;

  @ApiPropertyOptional({ enum: SupplierStatus, default: SupplierStatus.ACTIVE })
  @IsOptional()
  @IsEnum(SupplierStatus)
  status?: SupplierStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  responsibleInternalId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  zipCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  number?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  complement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxRegime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainCnae?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdIss?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdInss?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdIrrf?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdPis?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdCofins?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdCsll?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateSupplierDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  legalName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  personType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  municipalRegistration?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stateRegistration?: string;

  @ApiPropertyOptional({ enum: SupplierStatus })
  @IsOptional()
  @IsEnum(SupplierStatus)
  status?: SupplierStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  responsibleInternalId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  zipCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  number?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  complement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxRegime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainCnae?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdIss?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdInss?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdIrrf?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdPis?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdCofins?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  withholdCsll?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListSuppliersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ enum: SupplierStatus })
  @IsOptional()
  @IsEnum(SupplierStatus)
  status?: SupplierStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  responsibleInternalId?: string;

  @ApiPropertyOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  contractActive?: boolean;

  @ApiPropertyOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  documentPending?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  createdFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  createdTo?: string;
}

export class CreateSupplierContractDto {
  @ApiProperty()
  @IsString()
  contractCode!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional({ enum: SupplierContractStatus, default: SupplierContractStatus.DRAFT })
  @IsOptional()
  @IsEnum(SupplierContractStatus)
  status?: SupplierContractStatus;

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  monthlyValue?: number;

  @ApiPropertyOptional({ default: 30, minimum: 1, maximum: 180 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(180)
  renewalAlertDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ListExpiringSupplierContractsQueryDto {
  @ApiPropertyOptional({ default: 30, minimum: 1, maximum: 180 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(180)
  daysAhead = 30;
}

export class CreateSupplierContactDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSupplierContactDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsapp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateSupplierBankAccountDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankCode?: string;

  @ApiProperty()
  @IsString()
  bankName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiProperty()
  @IsString()
  accountNumber!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accountDigit?: string;

  @ApiPropertyOptional({ enum: SupplierBankAccountType, default: SupplierBankAccountType.CHECKING })
  @IsOptional()
  @IsEnum(SupplierBankAccountType)
  accountType?: SupplierBankAccountType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pixKey?: string;

  @ApiProperty()
  @IsString()
  holderName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  holderTaxId?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSupplierBankAccountDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bankName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accountNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  accountDigit?: string;

  @ApiPropertyOptional({ enum: SupplierBankAccountType })
  @IsOptional()
  @IsEnum(SupplierBankAccountType)
  accountType?: SupplierBankAccountType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pixKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  holderName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  holderTaxId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateSupplierDocumentDto {
  @ApiProperty({ enum: SupplierDocumentType })
  @IsEnum(SupplierDocumentType)
  documentType!: SupplierDocumentType;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.attachmentId !== undefined && obj.attachmentId !== null && obj.attachmentId !== '')
  @IsUUID()
  attachmentId?: string;

  @ApiPropertyOptional({ enum: SupplierDocumentStatus, default: SupplierDocumentStatus.PENDING })
  @IsOptional()
  @IsEnum(SupplierDocumentStatus)
  status?: SupplierDocumentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  verifiedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.uploadedById !== undefined && obj.uploadedById !== null && obj.uploadedById !== '')
  @IsUUID()
  uploadedById?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.verifiedById !== undefined && obj.verifiedById !== null && obj.verifiedById !== '')
  @IsUUID()
  verifiedById?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSupplierDocumentDto {
  @ApiPropertyOptional({ enum: SupplierDocumentType })
  @IsOptional()
  @IsEnum(SupplierDocumentType)
  documentType?: SupplierDocumentType;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.attachmentId !== undefined && obj.attachmentId !== null && obj.attachmentId !== '')
  @IsUUID()
  attachmentId?: string;

  @ApiPropertyOptional({ enum: SupplierDocumentStatus })
  @IsOptional()
  @IsEnum(SupplierDocumentStatus)
  status?: SupplierDocumentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  verifiedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.uploadedById !== undefined && obj.uploadedById !== null && obj.uploadedById !== '')
  @IsUUID()
  uploadedById?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.verifiedById !== undefined && obj.verifiedById !== null && obj.verifiedById !== '')
  @IsUUID()
  verifiedById?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateSupplierHistoryDto {
  @ApiProperty({ enum: SupplierHistoryActionType })
  @IsEnum(SupplierHistoryActionType)
  actionType!: SupplierHistoryActionType;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  before?: Record<string, unknown>;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  after?: Record<string, unknown>;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.actorId !== undefined && obj.actorId !== null && obj.actorId !== '')
  @IsUUID()
  actorId?: string;
}

export class CreateSupplierOperationalLinkDto {
  @ApiProperty({ enum: SupplierOperationalLinkType })
  @IsEnum(SupplierOperationalLinkType)
  linkType!: SupplierOperationalLinkType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateSupplierOperationalLinkDto {
  @ApiPropertyOptional({ enum: SupplierOperationalLinkType })
  @IsOptional()
  @IsEnum(SupplierOperationalLinkType)
  linkType?: SupplierOperationalLinkType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referenceName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
