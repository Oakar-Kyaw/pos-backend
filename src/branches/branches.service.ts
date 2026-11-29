import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { PrismaService } from 'prisma/prisma.service';
import { hashedPassword } from 'src/utils/hash-password';
import { Role } from '@prisma/client';

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBranchDto, companyId: number) {
    const { password, ...branchData } = dto;

    try {
      const passwordHash = await hashedPassword(password);

      const result = await this.prisma.$transaction(async (tx) => {
        const branch = await tx.branch.create({
          data: { ...branchData, companyId },
        });

        const user = await tx.user.create({
          data: {
            email: branch.email,
            password: passwordHash,
            companyId,
            branchId: branch.id,
            role: Role.ADMIN,
          },
        });

        return { branch, userId: user.id };
      });

      return {
        success: true,
        message: 'Branch created successfully',
        data: result.branch,
      };
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Branch or user email already exists');
      }
      throw error;
    }
  }

  async findAll(companyId: number) {
    const branches = await this.prisma.branch.findMany({
      where: { companyId, isDeleted: false },
      orderBy: { id: 'asc' },
    });

    return {
      success: true,
      message: 'Branches fetched successfully',
      data: branches,
    };
  }

  async findOne(id: number, companyId: number) {
    const branch = await this.prisma.branch.findFirst({
      where: { id, companyId, isDeleted: false },
    });

    if (!branch) throw new NotFoundException('Branch not found');
    return {
      success: true,
      message: 'Branch fetched successfully',
      data: branch,
    };
  }

  async update(id: number, dto: UpdateBranchDto, companyId: number) {
    try {
      const branch = await this.prisma.$transaction(async (tx) => {
        const existingBranch = await tx.branch.findFirst({
          where: { id, companyId, isDeleted: false },
        });

        if (!existingBranch) {
          throw new NotFoundException('Branch not found');
        }

        const existingUser = await tx.user.findFirst({
          where: { branchId: id, companyId, isDeleted: false },
        });
        const { password: newPassword, ...branchData } = dto;
        const emailChanged =
          dto.email !== undefined && dto.email !== existingBranch.email;

        const updatedBranch = await tx.branch.update({
          where: { id },
          data: branchData,
        });

        if (emailChanged && existingUser) {
          await tx.user.delete({ where: { id: existingUser.id } });
        }

        if (emailChanged || newPassword !== undefined || !existingUser) {
          const password =
            newPassword !== undefined
              ? await hashedPassword(newPassword)
              : existingUser?.password;

          if (!password) {
            throw new ConflictException(
              'A password is required to create the branch login user',
            );
          }

          if (emailChanged || !existingUser) {
            await tx.user.create({
              data: {
                email: updatedBranch.email,
                password,
                companyId,
                branchId: updatedBranch.id,
                role: existingUser?.role ?? Role.ADMIN,
              },
            });
          } else {
            await tx.user.update({
              where: { id: existingUser.id },
              data: { password },
            });
          }
        }

        return updatedBranch;
      });
      return {
        success: true,
        message: 'Branch updated successfully',
        data: branch,
      };
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Branch email already exists');
      }
      throw error;
    }
  }

  async remove(id: number, companyId: number) {
    await this.findOne(id, companyId);

    const branch = await this.prisma.branch.update({
      where: { id },
      data: { isDeleted: true },
    });

    return {
      success: true,
      message: 'Branch deleted successfully',
      data: branch,
    };
  }
}
