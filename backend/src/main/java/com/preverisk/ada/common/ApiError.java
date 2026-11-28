package com.preverisk.ada.common;

public record ApiError(int status, String code, String message) {
}
