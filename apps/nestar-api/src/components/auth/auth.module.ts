import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { HttpModule } from '@nestjs/axios';
import { JwtModule } from '@nestjs/jwt';

@Module({
	imports: [
		HttpModule,
		// registerAsync: the factory runs after ConfigModule has loaded .env
		JwtModule.registerAsync({
			useFactory: () => {
				const secret = process.env.SECRET_TOKEN;
				if (!secret) throw new Error('SECRET_TOKEN is not defined!');
				return { secret, signOptions: { expiresIn: '30d' } };
			},
		}),
	],

	providers: [AuthService],
	exports: [AuthService],
})
export class AuthModule {}
