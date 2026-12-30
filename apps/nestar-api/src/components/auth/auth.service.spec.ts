import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { WithoutGuard } from './guards/without.guard';

const secret = 'unit-test-value';
const payload = { _id: '64b000000000000000000001', memberNick: 'deen', memberType: 'USER' };

const graphqlContext = (token?: string): any => {
	const req: any = { headers: { authorization: `Bearer ${token ?? ''}`.trim() }, body: {} };
	return { contextType: 'graphql', getArgByIndex: () => ({ req }), getHandler: () => undefined, req };
};

describe('token verification', () => {
	const jwtService = new JwtService({ secret });
	const authService = new AuthService(jwtService);
	const authGuard = new AuthGuard(authService);
	const rolesGuard = new RolesGuard({ get: () => ['USER'] } as any, authService);
	const withoutGuard = new WithoutGuard(authService);

	const invalidTokens: [string, string | undefined][] = [
		['expired', jwtService.sign(payload, { expiresIn: -10 })],
		['signed with another secret', jwtService.sign(payload, { secret: 'undefined' })],
		['malformed', 'bad.token.value'],
		['empty', undefined],
	];

	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => undefined);
		vi.spyOn(console, 'info').mockImplementation(() => undefined);
	});

	it.each(invalidTokens)('AuthGuard and RolesGuard answer 401 when the token is %s', async (_name, token) => {
		await expect(authGuard.canActivate(graphqlContext(token))).rejects.toBeInstanceOf(UnauthorizedException);
		await expect(rolesGuard.canActivate(graphqlContext(token))).rejects.toBeInstanceOf(UnauthorizedException);
	});

	it.each(invalidTokens)('WithoutGuard continues as a guest when the token is %s', async (_name, token) => {
		const context = graphqlContext(token);
		expect(await withoutGuard.canActivate(context)).toBe(true);
		expect(context.req.body.authMember).toBeNull();
	});

	it('all guards accept a valid token', async () => {
		for (const guard of [authGuard, rolesGuard, withoutGuard]) {
			const context = graphqlContext(jwtService.sign(payload));
			expect(await guard.canActivate(context)).toBe(true);
			expect(context.req.body.authMember.memberNick).toBe('deen');
		}
	});
});
