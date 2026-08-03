import { prisma } from '../../prisma-client';


//fetches the lead from leadId
const getLeadById = async ({
  leadId,
  clientId,
}: {
  leadId: string;
  clientId: string;
}) => {
  const response = await prisma.leads.findFirst({
    where: {
      lead_id: leadId,
      client_id: clientId,
    },
    include: {
      customers: true,
    },
  });

  return response;
};

//fetches all leads belonging to a client
const getLeads = async ({ clientId }: { clientId: string }) => {
  const response = await prisma.leads.findMany({
    where: {
      client_id: clientId,
    },
    include: {
      customers: true,
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  return response;
};

export const leadsModel = {
  getLeadById,
  getLeads,
};
