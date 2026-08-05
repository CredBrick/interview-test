import { prisma } from '../../prisma-client';
import { ConditionOperator } from './condition-types';

export const conditionModel = {
  addCondition: async ({
    fieldName,
    operator,
    value,
    description,
    clientId,
  }: {
    fieldName: string;
    operator: ConditionOperator;
    value: string;
    description?: string;
    clientId: string;
  }) => {
    return await prisma.approval_conditions.create({
      data: {
        field_name: fieldName,
        operator,
        value,
        description,
        client_id: clientId,
      },
    });
  },

  removeCondition: async ({
    conditionId,
    clientId,
  }: {
    conditionId: string;
    clientId: string;
  }) => {
    return await prisma.approval_conditions.updateMany({
      where: {
        condition_id: conditionId,
        client_id: clientId,
      },
      data: {
        is_active: false,
      },
    });
  },

  getActiveConditions: async ({ clientId }: { clientId: string }) => {
    return await prisma.approval_conditions.findMany({
      where: {
        client_id: clientId,
        is_active: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  },

  getConditionById: async ({
    conditionId,
    clientId,
  }: {
    conditionId: string;
    clientId: string;
  }) => {
    return await prisma.approval_conditions.findFirst({
      where: {
        condition_id: conditionId,
        client_id: clientId,
        is_active: true,
      },
    });
  },
};
