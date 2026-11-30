"""Punto de entrada de la API: `uvicorn app.main:app --reload` desde api/."""

from asyncio import Lock
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.almacen import AlmacenMemoria
from app.rutas import (
    avisos,
    dev,
    estancias,
    habitaciones,
    intervenciones,
    recepcion,
    salud,
)
from app.semilla import cargar_semilla


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    # Si la semilla no encaja con el contrato, la API no arranca.
    app.state.semilla = cargar_semilla()
    app.state.almacen = AlmacenMemoria()
    app.state.turno_almacen = Lock()
    yield


app = FastAPI(title="Mi Sitio", lifespan=ciclo_de_vida)

# CORS abierto: la demo no tiene login y la web puede servirse desde cualquier host.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(salud.router)
app.include_router(habitaciones.router)
app.include_router(recepcion.router)
app.include_router(estancias.router)
app.include_router(intervenciones.router)
app.include_router(avisos.router)
app.include_router(dev.router)
