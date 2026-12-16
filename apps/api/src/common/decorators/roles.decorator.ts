import { SetMetadata } from '@nestjs/common';
import { Role } from '@biznes/database';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
