import { Test, TestingModule } from '@nestjs/testing';
import { SemiSubsriptionPlanService } from './semi-subsription-plan.service';

describe('SemiSubsriptionPlanService', () => {
  let service: SemiSubsriptionPlanService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SemiSubsriptionPlanService],
    }).compile();

    service = module.get<SemiSubsriptionPlanService>(SemiSubsriptionPlanService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
