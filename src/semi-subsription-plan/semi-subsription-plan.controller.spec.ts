import { Test, TestingModule } from '@nestjs/testing';
import { SemiSubsriptionPlanController } from './semi-subsription-plan.controller';

describe('SemiSubsriptionPlanController', () => {
  let controller: SemiSubsriptionPlanController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SemiSubsriptionPlanController],
    }).compile();

    controller = module.get<SemiSubsriptionPlanController>(SemiSubsriptionPlanController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
