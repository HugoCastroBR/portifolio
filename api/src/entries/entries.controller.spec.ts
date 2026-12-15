import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PublicController } from './entries.controller';

jest.mock('../auth/auth.guard', () => ({
  AuthGuard: class AuthGuard {},
}));

describe('PublicController.byCategory', () => {
  const findMany = jest.fn();
  let controller: PublicController;

  beforeEach(() => {
    findMany.mockReset().mockResolvedValue([]);
    controller = new PublicController({
      entry: { findMany },
    } as unknown as PrismaService);
  });

  it.each([
    ['experience', 'EXPERIENCE'],
    ['project', 'PROJECT'],
    ['course', 'COURSE'],
  ])(
    'returns published %s entries with default sorting',
    async (category, type) => {
      await controller.byCategory(category);

      expect(findMany).toHaveBeenCalledWith({
        where: { type, published: true },
        orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
      });
    },
  );

  it('accepts orderby and order to customize sorting', async () => {
    await controller.byCategory('project', 'title', 'asc');

    expect(findMany).toHaveBeenCalledWith({
      where: { type: 'PROJECT', published: true },
      orderBy: [{ title: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
    });
  });

  it('accepts the orderBy alias and case-insensitive category and direction', async () => {
    await controller.byCategory('PROJECT', undefined, 'ASC', 'org');

    expect(findMany).toHaveBeenCalledWith({
      where: { type: 'PROJECT', published: true },
      orderBy: [{ org: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
    });
  });

  it.each([
    ['unknown', 'title', 'asc'],
    ['other', 'title', 'asc'],
    ['experience', 'password', 'asc'],
    ['experience', 'title', 'sideways'],
  ])(
    'rejects invalid category or sorting values (%s, %s, %s)',
    async (category, orderby, order) => {
      await expect(
        controller.byCategory(category, orderby, order),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(findMany).not.toHaveBeenCalled();
    },
  );
});
