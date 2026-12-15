import { BadRequestException, ConflictException } from '@nestjs/common';
import { validate } from 'class-validator';
import { PrismaService } from '../prisma.service';
import { UpdateUserDto, UsersController } from './users.controller';

jest.mock('../auth/auth.guard', () => ({
  AuthGuard: class AuthGuard {},
}));

describe('UsersController.update', () => {
  const findUnique = jest.fn<
    Promise<{ id: string } | null>,
    [{ where: { email: string } }]
  >();
  const update = jest.fn<
    Promise<unknown>,
    [
      {
        where: { id: string };
        data: {
          name?: string;
          email?: string;
          password?: string;
          role?: string;
        };
        select: Record<string, boolean>;
      },
    ]
  >();
  let controller: UsersController;

  beforeEach(() => {
    findUnique.mockReset();
    update.mockReset();
    controller = new UsersController({
      user: { findUnique, update },
    } as unknown as PrismaService);
  });

  it('restricts user management to administrators', () => {
    expect(Reflect.getMetadata('roles', UsersController)).toEqual(['ADMIN']);
  });

  it('does not allow an administrator to change their own role', async () => {
    await expect(
      controller.update('admin-id', { role: 'EDITOR' }, {
        user: { id: 'admin-id', role: 'ADMIN' },
      } as Parameters<UsersController['update']>[2]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
  });

  it('normalizes email and returns only safe user fields', async () => {
    findUnique.mockResolvedValue(null);
    update.mockResolvedValue({
      id: 'user-id',
      name: 'Pessoa Exemplo',
      email: 'pessoa@example.com',
      role: 'USER',
    });

    await controller.update(
      'user-id',
      { name: 'Pessoa Exemplo', email: ' Pessoa@Example.com ' },
      { user: { id: 'admin-id', role: 'ADMIN' } } as Parameters<
        UsersController['update']
      >[2],
    );

    expect(update).toHaveBeenCalledTimes(1);
    const [updateArgs] = update.mock.calls[0];
    expect(updateArgs.data).toEqual({
      name: 'Pessoa Exemplo',
      email: 'pessoa@example.com',
    });
    expect(updateArgs.select).toEqual({
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    });
    expect(updateArgs.select).not.toHaveProperty('password');
  });

  it('rejects duplicate email addresses', async () => {
    findUnique.mockResolvedValue({ id: 'another-user' });

    await expect(
      controller.update('user-id', { email: 'same@example.com' }, {
        user: { id: 'admin-id', role: 'ADMIN' },
      } as Parameters<UsersController['update']>[2]),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(update).not.toHaveBeenCalled();
  });

  it.each(['name', 'email', 'password', 'role'])(
    'rejects null for the optional %s field',
    async (field) => {
      const dto = Object.assign(new UpdateUserDto(), { [field]: null });
      const errors = await validate(dto);

      expect(errors.some((error) => error.property === field)).toBe(true);
    },
  );
});
