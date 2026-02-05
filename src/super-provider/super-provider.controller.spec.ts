import { Test, TestingModule } from '@nestjs/testing';
import { SuperProviderController } from './super-provider.controller';

describe('SuperProviderController', () => {
  let controller: SuperProviderController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SuperProviderController],
    }).compile();

    controller = module.get<SuperProviderController>(SuperProviderController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
