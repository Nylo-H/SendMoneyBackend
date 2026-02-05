import { SetMetadata } from '@nestjs/common';

export const REQUIRE_KYC_KEY = 'requireKyc';
export const RequireKyc = () => SetMetadata(REQUIRE_KYC_KEY, true);
