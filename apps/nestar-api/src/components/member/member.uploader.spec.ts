import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Readable } from 'stream';
import { MemberResolver } from './member.resolver';

const file = (filename: string, mimetype = 'image/png'): any => ({
	filename,
	mimetype,
	createReadStream: () => Readable.from(['data']),
});

describe('image uploaders', () => {
	const resolver = new MemberResolver({} as any);
	const cwd = process.cwd();
	let dir: string;

	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => undefined);
		dir = mkdtempSync(join(tmpdir(), 'nestar-upload-'));
		for (const target of ['member', 'property', 'article'])
			mkdirSync(join(dir, 'uploads', target), { recursive: true });
		process.chdir(dir);
	});

	afterEach(() => {
		process.chdir(cwd);
		rmSync(dir, { recursive: true });
	});

	it.each(['member', 'property', 'article'])('saves an image into uploads/%s', async (target) => {
		const url = await resolver.imageUploader(file('photo.PNG'), target);
		expect(url.startsWith(`uploads/${target}/`)).toBe(true);
		expect(existsSync(url)).toBe(true);

		const urls = await resolver.imagesUploader([Promise.resolve(file('a.jpg', 'image/jpeg'))], target);
		expect(urls).toHaveLength(1);
		expect(existsSync(urls[0])).toBe(true);
	});

	it.each(['..', '../..', 'member/..', 'other', ''])('rejects target "%s"', async (target) => {
		await expect(resolver.imageUploader(file('photo.png'), target)).rejects.toThrow('Bad Request!');
		await expect(resolver.imagesUploader([Promise.resolve(file('photo.png'))], target)).rejects.toThrow('Bad Request!');
		expect(readdirSync(dir)).toEqual(['uploads']);
	});

	it.each(['page.html', 'photo.png.html', 'script.js', 'noextension'])(
		'does not save "%s" sent with an image mimetype',
		async (filename) => {
			await expect(resolver.imageUploader(file(filename), 'member')).rejects.toThrow('Please provide');
			expect(await resolver.imagesUploader([Promise.resolve(file(filename))], 'member')).toEqual([]);
			expect(readdirSync('uploads/member')).toEqual([]);
		},
	);
});
