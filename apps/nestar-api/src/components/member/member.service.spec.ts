import { validate } from 'class-validator';
import { MemberInput } from '../../libs/dto/member/member.input';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { availableAgentSorts } from '../../libs/config';
import { MemberStatus, MemberType } from '../../libs/enums/member.enum';
import MemberSchema from '../../schemas/Member.model';
import { AuthService } from '../auth/auth.service';
import { MemberResolver } from './member.resolver';
import { MemberService } from './member.service';

const memberId = '64b000000000000000000001' as any;

describe('Member', () => {
	const authService = new AuthService({ signAsync: vi.fn().mockResolvedValue('token') } as any);
	let memberModel: any;
	let service: MemberService;

	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => undefined);
		memberModel = {
			findOneAndUpdate: vi.fn(() => ({ exec: async () => ({ _id: memberId }) })),
			findByIdAndUpdate: vi.fn(async () => ({ _id: memberId })),
			aggregate: vi.fn(() => ({ exec: async () => [{ list: [], metaCounter: [] }] })),
		};
		service = new MemberService(memberModel, {} as any, authService, {} as any, {} as any);
	});

	const signupErrors = async (memberType?: MemberType) =>
		validate(
			Object.assign(new MemberInput(), { memberNick: 'deen', memberPassword: '12345', memberPhone: '010', memberType }),
		);

	it('signup accepts USER, AGENT or no type, and rejects ADMIN', async () => {
		expect(await signupErrors()).toHaveLength(0);
		expect(await signupErrors(MemberType.USER)).toHaveLength(0);
		expect(await signupErrors(MemberType.AGENT)).toHaveLength(0);
		expect((await signupErrors(MemberType.ADMIN)).map((e) => e.property)).toEqual(['memberType']);
	});

	it('updateMember ignores memberType sent by the member', async () => {
		await new MemberResolver(service).updateMember({ memberType: MemberType.ADMIN, memberDesc: 'hi' }, memberId);
		expect(memberModel.findOneAndUpdate.mock.calls[0][1]).toEqual({ memberDesc: 'hi' });
	});

	it('hashes a new password in updateMember and updateMemberByAdmin', async () => {
		await service.updateMember(memberId, { memberPassword: 'newpass' });
		await service.updateMemberByAdmin({ _id: memberId, memberPassword: 'newpass' });

		for (const saved of [
			memberModel.findOneAndUpdate.mock.calls[0][1],
			memberModel.findByIdAndUpdate.mock.calls[0][1],
		]) {
			expect(saved.memberPassword).not.toBe('newpass');
			expect(await authService.comparePassword('newpass', saved.memberPassword)).toBe(true);
		}
	});

	it('getAllMembersByAdmin filters by memberStatus', async () => {
		await service.getAllMembersByAdmin({ page: 1, limit: 5, search: { memberStatus: MemberStatus.BLOCK } });
		expect(memberModel.aggregate.mock.calls[0][0][0]).toEqual({ $match: { memberStatus: MemberStatus.BLOCK } });
	});

	it('allows only nicks that can also log in', async () => {
		const errors = async (memberNick: string) =>
			validate(Object.assign(new MemberUpdate(), { _id: memberId, memberNick }));
		expect(await errors('deen')).toHaveLength(0);
		expect(await errors('ninechars')).toHaveLength(1);
	});

	it('sorts agents only by fields that exist in the schema', () => {
		for (const field of availableAgentSorts) expect(MemberSchema.path(field), field).toBeDefined();
	});
});
