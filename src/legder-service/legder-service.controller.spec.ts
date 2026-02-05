import { Test, TestingModule } from '@nestjs/testing';
import { LegderServiceController } from './legder-service.controller';

describe('LegderServiceController', () => {
  let controller: LegderServiceController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LegderServiceController],
    }).compile();

    controller = module.get<LegderServiceController>(LegderServiceController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
