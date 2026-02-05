import { Test, TestingModule } from '@nestjs/testing';
import { SuperProviderService } from './super-provider.service';

describe('SuperProviderService', () => {
  let service: SuperProviderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SuperProviderService],
    }).compile();

    service = module.get<SuperProviderService>(SuperProviderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
