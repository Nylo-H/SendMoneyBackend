import { PrismaClient } from '@prisma/client';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';

const prisma = new PrismaClient();

async function seedAccounts() {
  const chartOfAccounts = [
    { code: ACCOUNT_CODES.CENTRAL, name: 'Central Wallet', type: 'ASSET' },
    {
      code: ACCOUNT_CODES.USER_WALLET,
      name: 'User Wallets',
      type: 'LIABILITY',
    },
    {
      code: ACCOUNT_CODES.SUPER_PROVIDER,
      name: 'Super Providers',
      type: 'ASSET',
    },
    { code: ACCOUNT_CODES.PROVIDER, name: 'Providers', type: 'ASSET' },
    { code: ACCOUNT_CODES.CASH_OUT, name: 'Cash Out', type: 'ASSET' },
    { code: ACCOUNT_CODES.FEES, name: 'Platform Fees', type: 'REVENUE' },
  ];

  for (const account of chartOfAccounts) {
    await prisma.account.upsert({
      where: { code: account.code }, // ✅ clé unique
      update: {},
      create: { ...account, balance: BigInt(0) },
    });
  }

  console.log('✅ Comptes comptables créés avec succès');
}

seedAccounts().finally(() => prisma.$disconnect());
