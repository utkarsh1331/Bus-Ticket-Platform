from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update, delete
from typing import List
from ..database import get_db
from ..models.user import User, UserRole
from ..models.master import StorageMaster
from ..schemas.master import StorageCreate, StorageResponse, BulkChargeDivide
from .dependencies import get_current_user

router = APIRouter(prefix="/storage", tags=["Storage Management"])

@router.post("/", response_model=StorageResponse)
async def create_storage_item(item: StorageCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Only agents can manage storage.")
    
    new_item = StorageMaster(**item.model_dump(), agent_id=current_user.id)
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)
    return new_item

@router.get("/", response_model=List[StorageResponse])
async def list_storage_items(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Access denied.")
    
    stmt = select(StorageMaster).filter(StorageMaster.agent_id == current_user.id).order_by(StorageMaster.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/divide-charges")
async def divide_storage_charges(payload: BulkChargeDivide, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Access denied.")
    
    if not payload.item_ids:
        raise HTTPException(status_code=400, detail="No storage items selected.")
    
    # Calculate equal split
    charge_per_item = payload.total_amount / len(payload.item_ids)
    
    # Verify items belong to current agent and update them
    stmt = (
        update(StorageMaster)
        .where(StorageMaster.id.in_(payload.item_ids), StorageMaster.agent_id == current_user.id)
        .values(charges=charge_per_item)
    )
    
    result = await db.execute(stmt)
    await db.commit()
    
    return {"message": f"Successfully updated {result.rowcount} storage items.", "charge_per_item": charge_per_item}

@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_storage_item(item_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(StorageMaster).filter(StorageMaster.id == item_id, StorageMaster.agent_id == current_user.id)
    result = await db.execute(stmt)
    item = result.scalars().first()
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
        
    await db.delete(item)
    await db.commit()
    return None
