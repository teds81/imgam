import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { BulletinImportService } from '../services/bulletin-import.service';
import { pool } from '../db';

const fail = (res: Response, error: any, status = 400) =>
  res.status(status).json({ message: error?.message || 'Opération impossible.' });

async function audit(req: AuthRequest, action: string, id: number | null, details: unknown = {}) {
  try {
    await pool.query(
      'INSERT INTO audit_logs(user_id,action,entity,entity_id,details,ip_address) VALUES(?,?,?,?,?,?)',
      [req.user?.id || null, action, 'bulletin_imports', id, JSON.stringify(details), req.ip]
    );
  } catch (e) {
    console.error('Audit log indisponible', e);
  }
}

export const importBulletin = async (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ message: 'PDF manquant.' });
  try {
    const result = await BulletinImportService.process(
      req.file.path,
      req.file.originalname,
      req.user?.id || null
    );
    await audit(req, 'import', result.id, result);
    return res.status(201).json(result);
  } catch (error: any) {
    return res.status(422).json({ message: error.message, importId: error.importId });
  }
};

export const listBulletins = async (_req: AuthRequest, res: Response) => {
  try {
    res.json(await BulletinImportService.list());
  } catch (e) {
    fail(res, e, 500);
  }
};

export const getBulletin = async (req: AuthRequest, res: Response) => {
  try {
    const data = await BulletinImportService.detail(Number(req.params.id));
    if (!data) return res.status(404).json({ message: 'Import introuvable.' });
    res.json(data);
  } catch (e) {
    fail(res, e, 500);
  }
};

export const updateEntry = async (req: AuthRequest, res: Response) => {
  try {
    const row = await BulletinImportService.updateEntry(Number(req.params.id), req.body || {});
    if (!row) return res.status(404).json({ message: 'Bulletin introuvable.' });
    res.json(row);
  } catch (e) {
    fail(res, e);
  }
};

export const updateLine = async (req: AuthRequest, res: Response) => {
  try {
    const row = await BulletinImportService.updateLine(Number(req.params.id), req.body || {});
    if (!row) return res.status(404).json({ message: 'Ligne introuvable.' });
    res.json(row);
  } catch (e) {
    fail(res, e);
  }
};

export const deleteLine = async (req: AuthRequest, res: Response) => {
  try {
    if (!(await BulletinImportService.deleteLine(Number(req.params.id))))
      return res.status(404).json({ message: 'Ligne introuvable.' });
    res.json({ message: 'Ligne supprimée.' });
  } catch (e) {
    fail(res, e);
  }
};

export const validateBulletin = async (req: AuthRequest, res: Response) => {
  try {
    const ids = Array.isArray(req.body?.entryIds)
      ? req.body.entryIds.map(Number).filter(Boolean)
      : undefined;
    const result = await BulletinImportService.validate(
      Number(req.params.id),
      req.user?.id || null,
      ids
    );
    await audit(req, 'validate', Number(req.params.id), result);
    res.json(result);
  } catch (e) {
    fail(res, e, 500);
  }
};

export const removeBulletin = async (req: AuthRequest, res: Response) => {
  try {
    if (!(await BulletinImportService.remove(Number(req.params.id))))
      return res.status(404).json({ message: 'Import introuvable.' });
    await audit(req, 'delete', Number(req.params.id));
    res.json({ message: 'Import supprimé. Les notes déjà publiées sont conservées.' });
  } catch (e) {
    fail(res, e, 500);
  }
};

export const addExtra = async (req: AuthRequest, res: Response) => {
  try {
    const row = await BulletinImportService.addExtra(Number(req.params.id), req.body || {});
    if (!row) return res.status(404).json({ message: 'Bulletin introuvable.' });
    res.status(201).json(row);
  } catch (e) {
    fail(res, e);
  }
};

export const updateExtra = async (req: AuthRequest, res: Response) => {
  try {
    const row = await BulletinImportService.updateExtra(Number(req.params.id), req.body || {});
    if (!row) return res.status(404).json({ message: 'Élément introuvable.' });
    res.json(row);
  } catch (e) {
    fail(res, e);
  }
};

export const deleteExtra = async (req: AuthRequest, res: Response) => {
  try {
    if (!(await BulletinImportService.deleteExtra(Number(req.params.id))))
      return res.status(404).json({ message: 'Élément introuvable.' });
    res.json({ message: 'Élément supprimé.' });
  } catch (e) {
    fail(res, e);
  }
};
