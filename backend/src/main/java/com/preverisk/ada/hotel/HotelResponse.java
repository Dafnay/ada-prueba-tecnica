package com.preverisk.ada.hotel;

public record HotelResponse(Long id, String nombre, String ciudad, String compania) {

    public static HotelResponse from(Hotel hotel) {
        return new HotelResponse(hotel.getId(), hotel.getNombre(), hotel.getCiudad(), hotel.getCompania());
    }
}
