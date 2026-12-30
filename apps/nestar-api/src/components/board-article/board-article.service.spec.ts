import { BoardArticleStatus } from '../../libs/enums/board-article.enum';
import { ViewGroup } from '../../libs/enums/view.enum';
import { BoardArticleService } from './board-article.service';

const _id = '64b000000000000000000001' as any;
const memberId = '64b000000000000000000002' as any;

describe('BoardArticleService', () => {
	let memberService: any;
	let viewService: any;
	let service: BoardArticleService;

	beforeEach(() => {
		const model: any = {
			findOne: vi.fn(() => ({ lean: () => ({ exec: async () => ({ _id, memberId }) }) })),
			findOneAndUpdate: vi.fn(() => ({ exec: async () => ({ _id, memberId }) })),
		};
		memberService = { memberStatsEditor: vi.fn(), getMember: vi.fn() };
		viewService = { recordView: vi.fn().mockResolvedValue(null) };
		service = new BoardArticleService(model, memberService, viewService, { checkLikeExistence: vi.fn() } as any);
	});

	it('records an article view as ARTICLE', async () => {
		await service.getBoardArticle(memberId, _id);
		expect(viewService.recordView).toHaveBeenCalledWith({ memberId, viewRefId: _id, viewGroup: ViewGroup.ARTICLE });
	});

	it('decreases memberArticles only when the article is deleted', async () => {
		await service.updateBoardArticle(memberId, { _id, articleStatus: BoardArticleStatus.ACTIVE });
		expect(memberService.memberStatsEditor).not.toHaveBeenCalled();

		await service.updateBoardArticle(memberId, { _id, articleStatus: BoardArticleStatus.DELETE });
		expect(memberService.memberStatsEditor.mock.calls).toEqual([
			[{ _id: memberId, targetKey: 'memberArticles', modifier: -1 }],
		]);
	});
});
