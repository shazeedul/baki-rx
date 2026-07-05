export const applyLWW = (localRow: any, remoteRow: any) => {
  const localTime = new Date(localRow.updated_at).getTime();
  const remoteTime = new Date(remoteRow.updated_at).getTime();
  return localTime > remoteTime ? localRow : remoteRow;
};
