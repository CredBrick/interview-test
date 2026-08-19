import { condition_operator } from '@prisma/client';
import { v4 as uuid } from 'uuid';
import { prisma } from '../../prisma-client';

const addCondition = async ({
  field,
  operator,
  value,
  description,
  isActive,
  clientId,
}: {
  field: string;
  operator: condition_operator;
  value: number;
  description?: string;
  isActive?: boolean;
  clientId: string;
}) => {
  const response = await prisma.approval_condition.create({
    data: {
      condition_id: uuid(),
      client_id: clientId,
      field,
      operator,
      value,
      description: description ?? null,
      is_active: isActive ?? true,
    },
  });

  return response;
};

const getConditions = async ({
  clientId,
  activeOnly,
}: {
  clientId: string;
  activeOnly?: boolean;
}) => {
  const response = await prisma.approval_condition.findMany({
    where: {
      client_id: clientId,
      ...(activeOnly ? { is_active: true } : {}),
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  return response;
};

const getActiveConditions = async ({ clientId }: { clientId: string }) => {
  const response = await prisma.approval_condition.findMany({
    where: {
      client_id: clientId,
      is_active: true,
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  return response;
};

const getConditionById = async ({
  conditionId,
  clientId,
}: {
  conditionId: string;
  clientId: string;
}) => {
  const response = await prisma.approval_condition.findFirst({
    where: {
      condition_id: conditionId,
      client_id: clientId,
    },
  });

  return response;
};

const removeCondition = async ({
  conditionId,
  clientId,
}: {
  conditionId: string;
  clientId: string;
}) => {
  const response = await prisma.approval_condition.delete({
    where: {
      condition_id: conditionId,
      client_id: clientId,
    },
  });

  return response;
};

export const conditionModel = {
  addCondition,
  getConditions,
  getActiveConditions,
  getConditionById,
  removeCondition,
};
