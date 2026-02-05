import { PrismaClient, TypeUtilisateur } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { encryptBigInt } from 'src/utils/crypto.util';
import { v4 as uuidv4 } from 'uuid';
import { ValidationStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // --- SUPERADMIN ---
  const superadminUser = await prisma.user.upsert({
    where: { email: 'superadmin@test.com' }, // ✅ clé unique
    update: {},
    create: {
      id: uuidv4(),
      email: 'superadmin@test.com',
      phoneNumber: '+237600000001',
      countryCode: 'CM',
      matricule: 'MATRICULE_SUPERADMIN',
      typeUtilisateur: TypeUtilisateur.superadmin,
    },
  });

  await prisma.superadmin.upsert({
    where: { userId: superadminUser.id },
    update: {},
    create: {
      userId: superadminUser.id,
      firstName: 'Super',
      lastName: 'Admin',
    },
  });

  await prisma.credential.upsert({
    where: { userId: superadminUser.id },
    update: {},
    create: {
      userId: superadminUser.id,
      passwordHash: await bcrypt.hash('superpass', 10),
      pinHash: await bcrypt.hash('1111', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: superadminUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: superadminUser.id,
      balance: encryptBigInt(BigInt(1_000_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  // --- ADMIN ---
  const dep1 = await prisma.department.upsert({
    where: { name: 'Direction Générale' }, // ✅ clé unique
    update: {},
    create: {
      id: uuidv4(),
      name: 'Direction Générale',
      description: 'Département principal pour les administrateurs',
      isActive: true,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'admin@test.com',
      phoneNumber: '+237600000002',
      countryCode: 'CM',
      matricule: 'MATRICULE_ADMIN',
      typeUtilisateur: TypeUtilisateur.admin,
    },
  });

  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      firstName: 'Alice',
      lastName: 'Admin',
      departmentId: dep1.id,
    },
  });

  await prisma.credential.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      passwordHash: await bcrypt.hash('adminpass', 10),
      pinHash: await bcrypt.hash('2222', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: adminUser.id,
      balance: encryptBigInt(BigInt(500_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  // --- CLIENT 1 ---
  const clientUser = await prisma.user.upsert({
    where: { email: 'client@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'client@test.com',
      phoneNumber: '+237600000003',
      countryCode: 'CM',
      matricule: 'MATRICULE_CLIENT',
      typeUtilisateur: TypeUtilisateur.client,
    },
  });

  await prisma.client.upsert({
    where: { userId: clientUser.id },
    update: {},
    create: {
      userId: clientUser.id,
      firstName: 'Bob',
      lastName: 'Client',
      referralCode: 'REF123',
    },
  });

  await prisma.credential.upsert({
    where: { userId: clientUser.id },
    update: {},
    create: {
      userId: clientUser.id,
      passwordHash: await bcrypt.hash('clientpass', 10),
      pinHash: await bcrypt.hash('3333', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: clientUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: clientUser.id,
      balance: encryptBigInt(BigInt(200_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  await prisma.kycClient.upsert({
    where: { userId: clientUser.id },
    update: {},
    create: {
      userId: clientUser.id,
      idCardFront: 'front.png',
      idCardBack: 'back.png',
      userPhoto: 'photo.png',
      selfieWithIdCard: 'selfie.png',
      validationStatus: ValidationStatus.APPROVED,
    },
  });

  // --- CLIENT 2 ---
  const clientUser2 = await prisma.user.upsert({
    where: { email: 'client2@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'client2@test.com',
      phoneNumber: '+237657282086',
      countryCode: 'CM',
      matricule: 'MATRICULE_CLIENT2',
      typeUtilisateur: TypeUtilisateur.client,
    },
  });

  await prisma.client.upsert({
    where: { userId: clientUser2.id },
    update: {},
    create: {
      userId: clientUser2.id,
      firstName: 'Alice',
      lastName: 'Client',
      referralCode: 'REF456',
    },
  });

  await prisma.credential.upsert({
    where: { userId: clientUser2.id },
    update: {},
    create: {
      userId: clientUser2.id,
      passwordHash: await bcrypt.hash('client2pass', 10),
      pinHash: await bcrypt.hash('4444', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: clientUser2.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: clientUser2.id,
      balance: encryptBigInt(BigInt(150_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  await prisma.kycClient.upsert({
    where: { userId: clientUser2.id },
    update: {},
    create: {
      userId: clientUser2.id,
      idCardFront: 'front2.png',
      idCardBack: 'back2.png',
      userPhoto: 'photo2.png',
      selfieWithIdCard: 'selfie2.png',
      validationStatus: ValidationStatus.VERIFIED,
    },
  });

  // --- COMPANY ---
  const companyUser = await prisma.user.upsert({
    where: { email: 'company@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'company@test.com',
      phoneNumber: '+237600000004',
      countryCode: 'CM',
      matricule: 'MATRICULE_COMPANY',
      typeUtilisateur: TypeUtilisateur.entreprise,
    },
  });

  await prisma.company.upsert({
    where: { userId: companyUser.id },
    update: {},
    create: {
      userId: companyUser.id,
      companyName: 'TechCorp',
      registrationNumber: 'RC123456',
    },
  });

  await prisma.credential.upsert({
    where: { userId: companyUser.id },
    update: {},
    create: {
      userId: companyUser.id,
      passwordHash: await bcrypt.hash('companypass', 10),
      pinHash: await bcrypt.hash('4444', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: companyUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: companyUser.id,
      balance: encryptBigInt(BigInt(1_500_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  await prisma.kycCompany.upsert({
    where: { userId: companyUser.id },
    update: {},
    create: {
      userId: companyUser.id,
      registrationDocument: 'doc.pdf',
      articlesOfAssociation: 'statuts.pdf',
      validationStatus: ValidationStatus.APPROVED,
    },
  });

  // --- SUPERPROVIDER ---
  const superProviderUser = await prisma.user.upsert({
    where: { email: 'superprov@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'superprov@test.com',
      phoneNumber: '+237600000005',
      countryCode: 'CM',
      matricule: 'MATRICULE_SUPERPROV',
      typeUtilisateur: TypeUtilisateur.superprovider,
    },
  });

  await prisma.credential.upsert({
    where: { userId: superProviderUser.id },
    update: {},
    create: {
      userId: superProviderUser.id,
      passwordHash: await bcrypt.hash('superprovpass', 10),
      pinHash: await bcrypt.hash('5555', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: superProviderUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: superProviderUser.id,
      balance: encryptBigInt(BigInt(5000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  const zone = await prisma.zone.upsert({
    where: { name: 'Default Zone' },
    update: {},
    create: {
      id: uuidv4(),
      name: 'Default Zone',
      parentId: null,
    },
  });

  await prisma.superprovider.upsert({
    where: { userId: superProviderUser.id },
    update: {},
    create: {
      // champs scalaires obligatoires
      firstName: 'Sam',
      lastName: 'SuperProv',
      fundsAmount: encryptBigInt(BigInt(100000n)), // champ String dans ton schema
      // relations (prisma attend des nested connect / create)
      user: { connect: { id: superProviderUser.id } },
      zone: { connect: { id: zone.id } },
    },
  });

  // --- PROVIDER ---
  const providerUser = await prisma.user.upsert({
    where: { email: 'provider@test.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'provider@test.com',
      phoneNumber: '+237600000006',
      countryCode: 'CM',
      matricule: 'MATRICULE_PROVIDER',
      typeUtilisateur: TypeUtilisateur.provider,
    },
  });

  await prisma.provider.upsert({
    where: { userId: providerUser.id }, // userId est @id/@unique dans ton schema
    update: {},
    create: {
      firstName: 'Paul',
      lastName: 'Provider',
      // champs scalaires obligatoires (dans ton schema ce sont des String chiffrés)
      cashDeposit: encryptBigInt(BigInt(0n)), // ou une valeur par défaut chiffrée
      cashWithdrawal: encryptBigInt(BigInt(0n)), // idem
      // relations
      user: { connect: { id: providerUser.id } },
      superProvider: { connect: { id: superProviderUser.id } }, // connect sur User.id du superprovider
      zone: { connect: { id: zone.id } },
    },
  });

  await prisma.credential.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      userId: providerUser.id,
      passwordHash: await bcrypt.hash('providerpass', 10),
      pinHash: await bcrypt.hash('6666', 10),
      lastPasswordChangeAt: new Date(),
      lastPinChangeAt: new Date(),
    },
  });

  await prisma.wallet.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      id: uuidv4(),
      userId: providerUser.id,
      balance: encryptBigInt(BigInt(300_000)),
      currency: 'XAF',
      status: 'ACTIVE',
    },
  });

  await prisma.kycProvider.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      userId: providerUser.id,
      idCardFront: 'front.png',
      idCardBack: 'back.png',
      signedAgreement: 'agreement.pdf',
      validationStatus: ValidationStatus.APPROVED,
    },
  });

  console.log('✅ Seed terminé avec plusieurs rôles et KYC (idempotent)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
