import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsPort,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator'

export class ConfigurationDatabaseDto {
  @IsString()
  uri!: string
}

export class ConfigurationServersHttpDto {
  @IsPort()
  port!: string
}

export class ConfigurationServersGrpcDto {
  @IsPort()
  port!: string

  @IsString()
  @IsNotEmpty()
  authSecret!: string
}

export class ConfigurationServersDto {
  @Type(() => ConfigurationServersHttpDto)
  @ValidateNested() http!: ConfigurationServersHttpDto

  @Type(() => ConfigurationServersGrpcDto)
  @ValidateNested() grpc!: ConfigurationServersGrpcDto
}

export class ConfigurationAuthDto {
  @IsString()
  jwtSecret!: string

  @IsString()
  jwtExpiration!: string

  @IsNumberString()
  @Matches(/^[1-9]\d*$/)
  magicLinkExpiration!: string

  @IsString()
  magicLinkLoginUrl!: string

  @IsString()
  resetPasswordUrl!: string
}

export class ConfigurationNotificationsDto {
  @IsString()
  url!: string
}

export class ConfigurationRateLimitItemDto {
  @IsInt()
  @Min(1)
  max!: number

  @IsInt()
  @Min(1000)
  windowMs!: number
}

export class ConfigurationRateLimitDto {
  @Type(() => ConfigurationRateLimitItemDto)
  @ValidateNested() login!: ConfigurationRateLimitItemDto

  @Type(() => ConfigurationRateLimitItemDto)
  @ValidateNested() createUser!: ConfigurationRateLimitItemDto

  @Type(() => ConfigurationRateLimitItemDto)
  @ValidateNested() updatePassword!: ConfigurationRateLimitItemDto

  @Type(() => ConfigurationRateLimitItemDto)
  @ValidateNested() verification!: ConfigurationRateLimitItemDto
}

export class ConfigurationDto {
  @IsIn(['development', 'production'])
  environment!: 'development' | 'production'

  @Type(() => ConfigurationDatabaseDto)
  @ValidateNested() database!: ConfigurationDatabaseDto

  @Type(() => ConfigurationServersDto)
  @ValidateNested() servers!: ConfigurationServersDto

  @Type(() => ConfigurationAuthDto)
  @ValidateNested() auth!: ConfigurationAuthDto

  @Type(() => ConfigurationNotificationsDto)
  @ValidateNested() notifications!: ConfigurationNotificationsDto

  @Type(() => ConfigurationRateLimitDto)
  @ValidateNested() rateLimit!: ConfigurationRateLimitDto
}
