import { Test, TestingModule } from '@nestjs/testing';
import { LegderServiceService } from './legder-service.service';

describe('LegderServiceService', () => {
  let service: LegderServiceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LegderServiceService],
    }).compile();

    service = module.get<LegderServiceService>(LegderServiceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
