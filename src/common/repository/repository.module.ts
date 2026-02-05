import { Module } from '@nestjs/common';
import { ProviderRepository } from './providerRepository';
import { UserRepository } from './userRepository';
import { WalletRepository } from './walletRepository';

@Module({
  providers: [ProviderRepository, UserRepository, WalletRepository],
  exports: [ProviderRepository, UserRepository, WalletRepository],
})
export class RepositoryModule {}
