import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AuthModule } from './auth.module';

describe('AuthModule', () => {
	const original = process.env.SECRET_TOKEN;

	afterEach(() => {
		if (original === undefined) delete process.env.SECRET_TOKEN;
		else process.env.SECRET_TOKEN = original;
	});

	it('signs tokens with the SECRET_TOKEN that is set after the module is imported', async () => {
		process.env.SECRET_TOKEN = 'unit-test-value';
		const module = await Test.createTestingModule({
			imports: [ConfigModule.forRoot({ ignoreEnvFile: true }), AuthModule],
		}).compile();
		const jwtService = module.get(JwtService, { strict: false });
		const token = await jwtService.signAsync({ memberNick: 'deen' });

		await expect(jwtService.verifyAsync(token, { secret: 'unit-test-value' })).resolves.toMatchObject({
			memberNick: 'deen',
		});
		await expect(jwtService.verifyAsync(token, { secret: 'undefined' })).rejects.toThrow();
	});

	it('does not start without SECRET_TOKEN', async () => {
		delete process.env.SECRET_TOKEN;
		await expect(Test.createTestingModule({ imports: [AuthModule] }).compile()).rejects.toThrow('SECRET_TOKEN');
	});
});
