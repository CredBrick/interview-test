import { v4 as uuid } from 'uuid';
import { prisma } from '../../prisma-client';

export type conditionOperator = "<" | "<=" | ">" | ">=" | "==" | "!="
export type conditionField = "cibil" | "monthly_income" | "loan_amt_approved" | "roi" | "tenure"


//client adds a conditom 
const addCondition = async ({
    clientId,
    field,
    operator,
    value,
}: {
    clientId: string;
    field: conditionField;
    operator: conditionOperator;
    value: number;
}) => {
    const response = await prisma.conditions.create({
        data: {
            condition_id: uuid(),
            client_id: clientId,
            condition_name: field,
            condition_operator: operator,
            condition_value: value,
        },
    });

    return response;
};

// delete a condition by its ID 
const deleteCondition = async ({
    conditionId,
    clientId,
}: {
    conditionId: string;
    clientId: string;
}) => {
    const response = await prisma.conditions.delete({
        where: {
            condition_id: conditionId,
            client_id: clientId,
        },
    });

    return response;
};

// get all conditions of a client
const getConditions = async ({ clientId }: { clientId: string }) => {
    const response = await prisma.conditions.findMany({
        where: {
            client_id: clientId,
        },
        orderBy: {
            created_at: 'desc',
        },
    });

    return response;
};

// find one condition by ID 
const getConditionById = async ({
    conditionId,
    clientId,
}: {
    conditionId: string;
    clientId: string;
}) => {
    const response = await prisma.conditions.findFirst({
        where: {
            condition_id: conditionId,
            client_id: clientId,
        },
    });

    return response;
};

export const conditionsModel = {
    addCondition,
    deleteCondition,
    getConditions,
    getConditionById,
};
