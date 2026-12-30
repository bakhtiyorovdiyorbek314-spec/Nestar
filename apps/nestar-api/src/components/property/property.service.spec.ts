import { availablePropertySorts } from '../../libs/config';
import { PropertyStatus } from '../../libs/enums/property.enum';
import PropertySchema from '../../schemas/Property.model';
import { PropertyService } from './property.service';

const _id = '64b000000000000000000001' as any;
const memberId = '64b000000000000000000002' as any;

describe('PropertyService', () => {
	let propertyModel: any;
	let memberService: any;
	let service: PropertyService;

	beforeEach(() => {
		propertyModel = { findOneAndUpdate: vi.fn(() => ({ exec: async () => ({ _id, memberId }) })) };
		memberService = { memberStatsEditor: vi.fn() };
		service = new PropertyService(propertyModel, memberService, {} as any, {} as any);
	});

	const updates = {
		updateProperty: (input: any) => service.updateProperty(memberId, input),
		updatePropertyByAdmin: (input: any) => service.updatePropertyByAdmin(input),
	};

	describe.each(['updateProperty', 'updatePropertyByAdmin'] as const)('%s', (method) => {
		it.each([
			[PropertyStatus.SOLD, 'soldAt'],
			[PropertyStatus.DELETE, 'deletedAt'],
		])('%s saves %s and decreases memberProperties once', async (propertyStatus, dateField) => {
			await updates[method]({ _id, propertyStatus });

			expect(propertyModel.findOneAndUpdate.mock.calls[0][1][dateField]).toBeInstanceOf(Date);
			expect(memberService.memberStatsEditor.mock.calls).toEqual([
				[{ _id: memberId, targetKey: 'memberProperties', modifier: -1 }],
			]);
		});

		it('an ordinary edit leaves memberProperties alone', async () => {
			await updates[method]({ _id, propertyTitle: 'New title' });
			expect(memberService.memberStatsEditor).not.toHaveBeenCalled();
		});
	});

	it('sorts properties only by fields that exist in the schema', () => {
		for (const field of availablePropertySorts) expect(PropertySchema.path(field), field).toBeDefined();
	});
});
