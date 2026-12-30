import { FollowService } from './follow.service';

describe('FollowService', () => {
	it('getMemberFollowers looks up meLiked by the followerId field', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => undefined);
		const followModel: any = { aggregate: vi.fn(() => ({ exec: async () => [{ list: [], metaCounter: [] }] })) };
		const service = new FollowService(followModel, {} as any, {} as any);

		await service.getMemberFollowers('member' as any, { page: 1, limit: 5, search: { followingId: 'target' as any } });

		const { list } = followModel.aggregate.mock.calls[0][0][2].$facet;
		const meLiked = list.find((stage: any) => stage.$lookup?.as === 'meLiked');
		expect(meLiked.$lookup.let.localLikeRefId).toBe('$followerId');
	});
});
