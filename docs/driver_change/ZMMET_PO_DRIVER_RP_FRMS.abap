*&---------------------------------------------------------------------*
*& Report  ZMMET_PO_DRIVER_RP
*&
*&---------------------------------------------------------------------*
* Title         : Purchase Order for Zambia (PO)
*----------------------------------------------------------------------*
* Project Rel.  :
* Object Type   : Smartforms
* Author        : Sabarish Lakshmanan (User ID : ABAP07)
* Functional    : Raman Pandey
*----------------------------------------------------------------------*
* Program description: This form used for creating Purchase order.
*----------------------------------------------------------------------*
* Change-History: Change history
* Date | Transport no. | UserName | Description
* 20.4.2015  DCDK919604   ABAP07   Purchase Order for Zambia (PO)
*&---------------------------------------------------------------------*

*&---------------------------------------------------------------------*
*&  Include           ZMMET_PO_DRIVER_RP_FRMS
*&---------------------------------------------------------------------*
*&---------------------------------------------------------------------*
*&      FORM  ENTRY_NEU
*&---------------------------------------------------------------------*
*       Subroutine called from NACE transaction
*----------------------------------------------------------------------*
FORM entry_neu USING return_code TYPE sy-subrc us_screen TYPE c. "#EC CALLED  "#EC NEEDED "#EC NEEDED

  IF nast-objky IS NOT INITIAL.

*---Initialize global data----------*
    PERFORM clear_data.
*---Fetch and validate data---------*
    PERFORM get_data.
*---Print the PO Form---------------*
    PERFORM print_form.

    IF sy-subrc = 0.
      CLEAR return_code.
    ENDIF.

  ENDIF.
ENDFORM.                    "ENTRY_NEU

START-OF-SELECTION.

*&---------------------------------------------------------------------*
*&      FORM  GET_DATA
*&---------------------------------------------------------------------*
*       Fetch data and calculate the quantities using condition types
*----------------------------------------------------------------------*
FORM get_data .

  DATA: lv_bukrs           TYPE ekko-bukrs,
        lv_lifnr           TYPE ekko-lifnr,
        lv_adrnr           TYPE t001-adrnr,
        lv_text            TYPE char3.


  CONSTANTS: lc_en   TYPE spras VALUE 'EN',
             lc_jpy  TYPE waers VALUE 'JPY',
             lc_zpol TYPE bsart VALUE 'ZPOL'.

  v_ebeln = nast-objky.

*GET THE COMPANY NAME

  SELECT SINGLE ebeln bukrs ernam bedat ekgrp lifnr frgke bsart waers zterm knumv inco1 inco2 dppct reswk INTO
                            (v_ebeln,lv_bukrs,g_ername,v_bedat,lv_ekgrp,lv_lifnr,v_frgke,v_bsart,v_waers,v_zterm,v_knumv,gv_inco1,gv_inco2,v_dppct,lv_reswk)
                             FROM ekko WHERE ebeln = v_ebeln.

  v_lifnr = lv_lifnr.

* GET CURRENCY KEY DECIMAL WORDS (CENTS,)

  SELECT SINGLE word1 word2 FROM ycurrdenom INTO (lv_dollars,lv_cents)
   WHERE curr = v_waers.

  SELECT SINGLE ktext FROM tcurt INTO lv_ktext WHERE waers = v_waers
                                                 AND spras = lc_en.
* GET THE DOWN PAYMENT TEXT

  SELECT SINGLE vtext INTO lv_vtext FROM tvzbt WHERE  zterm = v_zterm
                                                  AND spras = lc_en.
  IF lv_vtext IS INITIAL.
    SELECT SINGLE text1 INTO lv_vtext FROM t052u WHERE  zterm = v_zterm
                                                    AND spras = lc_en.
  ENDIF.
  PERFORM letter_change.

  SELECT SINGLE telfx smtp_addr INTO (v_buyertelfx, v_buyeremail ) FROM t024 WHERE ekgrp = lv_ekgrp.

  CLEAR v_buyeremail.

*  Call bapi BAPI_USER_GET_DETAIL

  CALL FUNCTION 'BAPI_USER_GET_DETAIL'
    EXPORTING
      username = g_ername
    TABLES
      return   = gt_return
      addsmtp  = gt_addsmtp.
  READ TABLE gt_addsmtp INTO gs_addsmtp INDEX 1.
  IF sy-subrc = 0.
    v_buyeremail = gs_addsmtp-e_mail.
  ENDIF.

*  Select address number
  SELECT SINGLE adrnr INTO lv_adrnr FROM t001 WHERE bukrs = lv_bukrs.

  IF sy-subrc = 0.

*   Select name of the addresse
    SELECT         name1 UP TO 1 ROWS
                         INTO v_company_name
                         FROM adrc WHERE addrnumber = lv_adrnr
      ORDER BY addrnumber
               date_from
               nation.
    ENDSELECT.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)
  ENDIF.

*GET THE PO NUMBER AND PO DATE
  IF lv_bukrs = '1140'.
    lv_text  = 'DCS'.
  ELSE.
    lv_text = 'DCZ'.
  ENDIF.

**SOC by Kalyan on 30.09.2026
   SELECT SINGLE * FROM zab_dcp_param INTO @DATA(ls_param) WHERE param1 = 'ZMMET_PO_DRIVER_RP_F'
                                                            AND  param2 = @nast-KSCHL
                                                            AND  param3 = @lv_bukrs
                                                            AND  value1 = @abap_true.
     IF sy-subrc = 0.
       lv_potext = abap_true.
     ENDIF.
**EOC by Kalayn on 30.09.2026
* get PO date
  CONCATENATE v_bedat+6(2)
              v_bedat+4(2)
              v_bedat(4) INTO v_podate SEPARATED  BY '-'.

*  Select buyer details
  SELECT SINGLE telfx smtp_addr ektel  INTO (v_buyertelfx, v_buyeremail,v_buyertele ) FROM t024 WHERE ekgrp = lv_ekgrp.

*GET THE PR DATE AND PR NO.
  SELECT SINGLE  banfn badat ebeln bednr INTO (v_banfn,v_badat,v_ebeln,v_bednr) "#EC CI_NOFIELD
                                 FROM eban WHERE ebeln = v_ebeln.

*  Select text details
  SELECT        text1 UP TO 1 ROWS
                      INTO v_text1 FROM t007s WHERE mwskz = v_mwskz
                                                    AND spras = lc_en
    ORDER BY spras
             kalsm
             mwskz.
  ENDSELECT.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)

*GET THE VENDOR DETAILS
  CLEAR: lv_adrnr.
  SELECT SINGLE adrnr ktokk INTO (lv_adrnr,lv_ktokk) FROM lfa1 WHERE lifnr = lv_lifnr.

  IF sy-subrc = 0.

*    Select detailed address
    SELECT
    addrnumber
    date_from
    nation
    name1
    name2
    street
    str_suppl1
    str_suppl2
    city2
    post_code1
    city1
    country
    tel_number
    fax_number
              INTO CORRESPONDING FIELDS OF TABLE it_vend
 FROM adrc WHERE addrnumber = lv_adrnr.
  ENDIF.                                     "SY-SUBRC

  IF lv_adrnr IS NOT INITIAL.
*    select email details
    SELECT        smtp_addr UP TO 1 ROWS
                            FROM adr6 INTO v_email WHERE addrnumber = lv_adrnr
      ORDER BY addrnumber
               persnumber
               date_from
               consnumber.
    ENDSELECT.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)

    IF it_vend IS NOT INITIAL.
*      select country details
      SELECT * FROM t005t INTO TABLE it_t005t FOR ALL ENTRIES IN it_vend
           WHERE spras = sy-langu
            AND  land1 = it_vend-country.
    ENDIF.
  ENDIF.
  IF it_t005t IS NOT INITIAL.
    LOOP AT it_t005t INTO wa_t005t.
    ENDLOOP.
  ENDIF.

  IF NOT it_vend IS INITIAL.
    LOOP AT it_vend INTO wa_vend.
    ENDLOOP.
  ENDIF.
*  select from custom table based on doc type
  SELECT        flag
          UP TO 1 ROWS
          FROM zmm_data_flag
          INTO v_flag
          WHERE object = v_bsart
    ORDER BY object
             flag.
  ENDSELECT.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)
*GET THE PURCHASE ORDER ITEM DETAILS
  SELECT ebeln
         ebelp
         matnr
         txz01
         werks
         meins
         menge
         netpr
         peinh
         netwr
         brtwr
         mwskz
         packno
         banfn
         INTO CORRESPONDING FIELDS OF TABLE  it_ekpo
    FROM ekpo WHERE ebeln = v_ebeln
  AND   loekz <> 'L'
    ORDER BY ebeln
             ebelp.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)

  IF NOT it_ekpo IS INITIAL.
*   select from eban table
** ORDER BY added by Zubin on 25.03.2020 as part of ABAP remediation
    SELECT * FROM eban INTO TABLE it_eban FOR ALL ENTRIES IN it_ekpo WHERE ebeln = it_ekpo-ebeln ORDER BY PRIMARY KEY. "#EC CI_NOFIELD
    DELETE ADJACENT DUPLICATES FROM it_eban COMPARING banfn.
*   select material description
    SELECT * FROM makt INTO TABLE it_makt FOR ALL ENTRIES IN it_ekpo WHERE matnr = it_ekpo-matnr.
  ENDIF.

  LOOP AT it_ekpo INTO wa_ekpo.
    READ TABLE it_makt INTO wa_makt WITH KEY matnr = wa_ekpo-matnr.

    v_menge = v_menge + wa_ekpo-menge.
    v_mwskz = wa_ekpo-mwskz.
    wa_ekpo-txz01 = wa_makt-maktx.
    CLEAR:wa_makt.
  ENDLOOP.
* select from konv to get condition records
  SELECT  *
            FROM prcd_elements INTO CORRESPONDING FIELDS OF TABLE lt_konv  WHERE knumv = v_knumv
    ORDER BY knumv
             kposn
             stunr
             zaehk.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)
  CLEAR: lv_kwert, v1_kwert, v1_zdoc, v1_zfob, v1_zpk1, v1_zpcf, v_kwert, v2_kwert,lv_oth.

  LOOP AT it_ekpo INTO wa_ekpo.
    LOOP AT lt_konv INTO ls_konv WHERE  knumv = v_knumv
                                  AND   kposn = wa_ekpo-ebelp.
      IF ls_konv-waers = lc_jpy OR v_waers = lc_jpy.
        ls_konv-kwert = ls_konv-kwert / 10.
      ENDIF.
* calculate quantity based on condition records
      IF ls_konv-kschl = 'JEXS'.                                                         " Tax caluclation for line item wise
        lv_kwert = lv_kwert + ls_konv-kwert.
      ELSEIF ls_konv-kschl = 'ZOTH'
        OR ls_konv-kschl =  'ZOT1'
        OR ls_konv-kschl = 'ZHAN'
        OR ls_konv-kschl = 'ZOT2'
        OR ls_konv-kschl = 'ZOT3'
        OR ls_konv-kschl = 'ZOT4'
        OR ls_konv-kschl = 'ZINC'
        OR ls_konv-kschl = 'ZSER'
        OR ls_konv-kschl = 'ZLCC'
        OR ls_konv-kschl = 'ZFIN'
        OR ls_konv-kschl = 'Z002'
         OR ls_konv-kschl = 'ZPOR'
        OR ls_konv-kschl = 'ZSCA'
        OR ls_konv-kschl = 'ZSHP'
        OR ls_konv-kschl = 'ZTMC'
        OR ls_konv-kschl = 'ZOB1'
        OR ls_konv-kschl = 'ZDOC'
        OR ls_konv-kschl = 'ZPC1'
        OR ls_konv-kschl = 'ZCD1'
        OR ls_konv-kschl = 'Z001'
        OR ls_konv-kschl = 'ZCLE'
        OR ls_konv-kschl = 'ZCVT'
        OR ls_konv-kschl = 'ZCLR'

        .
        lv_oth = lv_oth + ls_konv-kwert.

      ELSEIF ( ls_konv-kschl = 'P001' OR ls_konv-kschl = 'P000' OR ls_konv-kschl = 'PB00' OR ls_konv-kschl = 'P101' ).                       " Gross price calculations
* calculate quantity based on condition records
        lv_kwertf = ls_konv-kwert.
        CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
          EXPORTING
            currency        = v_waers
            amount_internal = lv_kwertf
          IMPORTING
            amount_display  = lv_kwertf
          EXCEPTIONS
            internal_error  = 1
            OTHERS          = 2.
        IF sy-subrc <> 0.
* Implement suitable error handling here
        ENDIF.
* calculate quantity based on condition records
        ls_konv-kwert = lv_kwertf.
        wa_ekpo-netpr =  ( ls_konv-kwert * ls_konv-kpein ) / wa_ekpo-menge .

        wa_ekpo-netwr = ls_konv-kwert.
        v_netpr = v_netpr + wa_ekpo-netwr.
      ELSEIF
        (                                                "ls_konv-kschl = 'ZOTH' OR
         ls_konv-kschl = 'ZINS'  OR ls_konv-kschl = 'ZINV'
        ).
        IF lv_lifnr = ls_konv-lifnr.
          v1_kwert = v1_kwert + ls_konv-kwert.
        ENDIF.
* calculate quantity based on condition records
      ELSEIF ( ls_konv-kschl = 'ZPK1' ).

        IF  lv_lifnr = ls_konv-lifnr.
          v1_zpk1 = v1_zpk1 + ls_konv-kwert.
        ENDIF.
* calculate quantity based on condition records
      ELSEIF ( ls_konv-kschl = 'ZPCF' ).
        v1_zpcf = v1_zpcf + ls_konv-kwert.
* calculate quantity based on condition records
      ELSEIF ( ls_konv-kschl = 'R000' OR ls_konv-kschl = 'R001' OR
               ls_konv-kschl = 'RA01' OR ls_konv-kschl = 'RC00' OR
               ls_konv-kschl = 'RB00' OR
               ls_konv-kschl = 'R002' OR ls_konv-kschl = 'KR00' OR
               ls_konv-kschl = 'R003' OR ls_konv-kschl = 'K000' ).

        v_kwert = v_kwert + ls_konv-kwert.
* calculate quantity based on condition records
      ELSEIF ( ls_konv-kschl = 'ZFR1' OR ls_konv-kschl = 'ZAIR' OR
               ls_konv-kschl = 'ZSEA' OR ls_konv-kschl = 'FRB1' OR ls_konv-kschl = 'HB00'
               OR ls_konv-kschl = 'FRC1' OR ls_konv-kschl = 'ZFOB' ).
* calculate quantity based on condition records
        IF lv_lifnr = ls_konv-lifnr.
          v2_kwert = v2_kwert + ls_konv-kwert.
        ENDIF.

        IF ls_konv-kschl = 'ZAIR'.
          lv_airsea = 'AIR'.
        ELSE.
          ls_konv-kschl = 'ZSEA'.
          lv_airsea = 'SEA'.
        ENDIF.
      ENDIF.
      MODIFY it_ekpo FROM wa_ekpo.
    ENDLOOP.
  ENDLOOP.
* calculate quantity based on condition records
  v_kwert1 = v_kwert.
  IF v_kwert1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = v_kwert1
      IMPORTING
        amount_display  = v_kwert1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
  v_kwert = v_kwert1.
  v2_kwert1 = v2_kwert.
* calculate quantity based on condition records
  IF v2_kwert1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = v2_kwert1
      IMPORTING
        amount_display  = v2_kwert1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v2_kwert = v2_kwert1.
  lv1_zpk1 = v1_zpk1.
  IF lv1_zpk1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = lv1_zpk1
      IMPORTING
        amount_display  = lv1_zpk1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v1_zpk1 = lv1_zpk1.
  CLEAR lv1_zpk1.
  lv1_zpk1 = v1_kwert.
  IF lv1_zpk1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = lv1_zpk1
      IMPORTING
        amount_display  = lv1_zpk1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v1_kwert = lv1_zpk1.
  v_fval = v_netpr + lv_kwert + v2_kwert + ( v1_kwert + v1_zdoc + v1_zfob + v1_zpk1 ) + v_kwert + lv_oth.
*select the package number
  IF NOT it_ekpo IS INITIAL.
    SELECT packno
            sub_packno FROM esll
            INTO CORRESPONDING FIELDS OF TABLE  it_esll
            FOR ALL ENTRIES IN it_ekpo
            WHERE packno = it_ekpo-packno.

  ENDIF.
*select package line items
  IF it_esll IS NOT INITIAL.
    SELECT packno
           introw                                                            " avoiding line item missing (Key field combination) by karthikeyan s - 22.03.2013
           sub_packno
           srvpos
           menge
           meins
           netwr
           ktext1
           tbtwr
       FROM esll
       INTO CORRESPONDING FIELDS OF  TABLE it_esll1
       FOR ALL ENTRIES IN it_esll
       WHERE packno = it_esll-sub_packno.


  ENDIF.

  SORT it_esll1 BY packno ASCENDING introw ASCENDING.
  SORT it_esll BY packno.
  CLEAR:it_esll.
  APPEND LINES OF it_esll1 TO it_esll.
*process the package line items
  LOOP AT it_esll INTO wa_esll.
    IF v_waers = lc_jpy.
      CLEAR lv_esllnetwr.
      lv_esllnetwr = wa_esll-netwr / 10 .
      v_netwr = v_netwr +  lv_esllnetwr .
    ELSE.
      v_netwr = v_netwr +  wa_esll-netwr .
    ENDIF.
    v_menge1 = v_menge1 + wa_esll-menge.
  ENDLOOP.


  IF NOT it_ekpo IS INITIAL.

*-Begin of HANA Adaptation
*---Old
*    SELECT  KNUMV
*            KPOSN
*            KSCHL
*            KWERT
*            LIFNR
*            WAERS
*              FROM KONV INTO CORRESPONDING FIELDS OF TABLE LT_KONV  WHERE KNUMV = V_KNUMV
*      ORDER BY KNUMV
*               KPOSN
*               STUNR
*               ZAEHK.
*---New
    SELECT  knumv, kposn, kschl, kwert, lifnr, waers FROM v_konv
                                                     INTO CORRESPONDING FIELDS OF TABLE @lt_konv
                                                    WHERE knumv = @v_knumv
                                                    ORDER BY knumv, kposn, stunr, zaehk.
*-End of HANA Adaptation
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)

    IF sy-subrc = 0.
      CLEAR: lv_kwert1, v1_kwert, v1_zdoc, v1_zfob, v1_zpk1, v_kwert, v2_kwert,lv_oth.

      LOOP AT it_ekpo INTO wa_ekpo.
        LOOP AT lt_konv INTO ls_konv WHERE knumv = v_knumv
                                     AND   kposn = wa_ekpo-ebelp.
          IF ls_konv-waers = lc_jpy OR v_waers = lc_jpy.
            ls_konv-kwert = ls_konv-kwert / 10.
          ENDIF.
* calculate quantity based on condition records
          IF ls_konv-kschl = 'JEXS'.
            lv_kwert1 = lv_kwert1 + ls_konv-kwert.
          ELSEIF    ls_konv-kschl = 'ZOTH'
                 OR ls_konv-kschl = 'ZOT1'
                 OR ls_konv-kschl = 'ZHAN'
                 OR ls_konv-kschl = 'ZOT2'
                 OR ls_konv-kschl = 'ZOT3'
                 OR ls_konv-kschl = 'ZOT4'
                 OR ls_konv-kschl = 'ZINC'
                 OR ls_konv-kschl = 'ZSER'
                 OR ls_konv-kschl = 'ZLCC'
                 OR ls_konv-kschl = 'ZFIN'
                 OR ls_konv-kschl = 'Z002'
                 OR ls_konv-kschl = 'ZPOR'
                 OR ls_konv-kschl = 'ZSCA'
                 OR ls_konv-kschl = 'ZSHP'
                 OR ls_konv-kschl = 'ZTMC'
                 OR ls_konv-kschl = 'ZOB1'
                 OR ls_konv-kschl = 'ZDOC'
                 OR ls_konv-kschl = 'ZPC1'
                 OR ls_konv-kschl = 'ZCD1'
                 OR ls_konv-kschl = 'Z001'
                 OR ls_konv-kschl = 'ZCLE'
                 OR ls_konv-kschl = 'ZCVT'
                 OR ls_konv-kschl = 'ZCLR'.

            IF ls_konv-lifnr = lv_lifnr.
              lv_oth = lv_oth + ls_konv-kwert.
            ENDIF.
* calculate quantity based on condition records
          ELSEIF ( ls_konv-kschl = 'ZINV'
                OR ls_konv-kschl = 'ZINS' ).

            IF ls_konv-lifnr = lv_lifnr.
              v1_kwert = v1_kwert + ls_konv-kwert.
            ENDIF.
* calculate quantity based on condition records
          ELSEIF ( ls_konv-kschl = 'ZPK1' ).

            IF ls_konv-lifnr = lv_lifnr.
              v1_zpk1 = v1_zpk1 + ls_konv-kwert.
            ENDIF.
* calculate quantity based on condition records
          ELSEIF ( ls_konv-kschl = 'R000' OR ls_konv-kschl = 'R001' OR              """Discount applicable

                 ls_konv-kschl = 'RA01' OR ls_konv-kschl = 'RC00' OR
                 ls_konv-kschl = 'RB00' OR
                 ls_konv-kschl = 'R002' OR ls_konv-kschl = 'KR00' OR ls_konv-kschl = 'R003' OR ls_konv-kschl = 'K000' ).

            v_kwert = v_kwert + ls_konv-kwert.
          ELSEIF ( ls_konv-kschl = 'ZFR1'    OR ls_konv-kschl = 'ZAIR'
                   OR ls_konv-kschl = 'ZSEA' OR ls_konv-kschl = 'FRB1' OR ls_konv-kschl = 'HB00'
                   OR ls_konv-kschl = 'FRC1' OR ls_konv-kschl = 'ZFOB').""freight
* calculate quantity based on condition records
            IF ls_konv-lifnr = lv_lifnr.
              v2_kwert = v2_kwert + ls_konv-kwert.
            ENDIF.
            IF ls_konv-kschl = 'ZAIR'.
              lv_airsea = 'AIR'.
            ELSE.
              ls_konv-kschl = 'ZSEA'.
              lv_airsea = 'SEA'.
            ENDIF.
          ENDIF.
        ENDLOOP.
      ENDLOOP.

    ENDIF.

  ENDIF.
  CLEAR v_kwert1.
  v_kwert1 = v_kwert.
  IF v_kwert1 IS NOT INITIAL.
* calculate quantity based on condition records
    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = v_kwert1
      IMPORTING
        amount_display  = v_kwert1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
  v_kwert = v_kwert1.
  CLEAR v2_kwert1.
  v2_kwert1 = v2_kwert.
* calculate quantity based on condition records
  IF v2_kwert1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = v2_kwert1
      IMPORTING
        amount_display  = v2_kwert1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v2_kwert = v2_kwert1.
  CLEAR lv1_zpk1.
  lv1_zpk1 = v1_zpk1.
  IF lv1_zpk1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = lv1_zpk1
      IMPORTING
        amount_display  = lv1_zpk1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v1_zpk1 = lv1_zpk1.
  CLEAR lv1_zpk1.
  lv1_zpk1 = v1_kwert.
  IF lv1_zpk1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = lv1_zpk1
      IMPORTING
        amount_display  = lv1_zpk1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v1_kwert = lv1_zpk1.
  CLEAR lv1_zpk1.
  lv1_zpk1 = v_netwr.
  IF lv1_zpk1 IS NOT INITIAL.

    CALL FUNCTION 'CURRENCY_AMOUNT_SAP_TO_DISPLAY'              "#EC CI_USAGE_OK[2340247]
      EXPORTING
        currency        = v_waers
        amount_internal = lv1_zpk1
      IMPORTING
        amount_display  = lv1_zpk1
      EXCEPTIONS
        internal_error  = 1
        OTHERS          = 2.
    IF sy-subrc <> 0.
* Implement suitable error handling here
    ENDIF.
  ENDIF.
* calculate quantity based on condition records
  v_netwr = lv1_zpk1.

  v_fval1 = v_netwr + lv_kwert1 + v2_kwert + ( v1_kwert + v1_zdoc + v1_zfob + v1_zpk1 ) + v_kwert + lv_oth .

*GET THE PLANT DETAILS
  READ TABLE it_ekpo INTO wa_ekpo INDEX 1.

  SELECT        eindt UP TO 1 ROWS
                      INTO lv_eindt1 FROM eket WHERE ebeln = wa_ekpo-ebeln
                                                AND ebelp = wa_ekpo-ebelp
    ORDER BY ebeln
             ebelp
             etenr.
  ENDSELECT.
* Order By Index0
* HANA FIX by GekkoBrain Codefixer (GB)

  CONCATENATE lv_eindt1+6(2)
      lv_eindt1+4(2)
      lv_eindt1(4) INTO lv_eindt SEPARATED  BY '/'.

  SELECT SINGLE *  INTO wa_plant
  FROM t001w
  WHERE werks = wa_ekpo-werks.
*GET THE PLANT DETAILS
  SELECT SINGLE landx50 FROM t005t INTO lv_landx50 WHERE land1 = wa_plant-land1 AND
                                                         spras = lc_en.
  SELECT SINGLE bezei FROM t005u INTO lv_bezei WHERE bland = wa_plant-regio AND
                                                     land1 = wa_plant-land1 AND
                                                     spras = lc_en.
*GET THE PLANT DETAILS
  IF lv_bezei IS NOT INITIAL.
    CONCATENATE lv_bezei 'State,'(001) INTO lv_bezei SEPARATED BY space.
  ENDIF.

** Replaced by Zubin on 28.03.2022 - P1 remediation
  CALL FUNCTION 'ZABF_ISP_CONVERT_FRSTCHAR_TOUP'    " 'ISP_CONVERT_FIRSTCHARS_TOUPPER'    "#EC CI_USAGE_OK[2469385]
    EXPORTING
      input_string  = wa_plant-name1
      separators    = ' -.,;:'
    IMPORTING
      output_string = wa_plant-name1.
** Replaced by Zubin on 28.03.2022 - P1 remediation
  CALL FUNCTION 'ZABF_ISP_CONVERT_FRSTCHAR_TOUP'    " 'ISP_CONVERT_FIRSTCHARS_TOUPPER'    "#EC CI_USAGE_OK[2469385]
    EXPORTING
      input_string  = wa_plant-stras
      separators    = ' -.,;:'
    IMPORTING
      output_string = wa_plant-stras.

  lv_str3 = wa_plant-stras.

  IF wa_ekpo-werks EQ '1000' AND v_bsart = lc_zpol.
    CLEAR: lv_str4, lv_str5.
    SPLIT wa_plant-name1 AT '&' INTO lv_str4 lv_str5 .
    CONCATENATE lv_str4 '& 2' INTO lv_str6 SEPARATED BY space.
  ENDIF.

*GET THE DEPARTMENT
  SELECT SINGLE eknam INTO v_departmnt FROM t024 WHERE ekgrp = lv_ekgrp.
  v_dept = v_departmnt+0(4).
  TRANSLATE v_dept TO UPPER CASE.

  CONCATENATE lv_text v_bedat(4) v_ebeln v_dept INTO v_pono SEPARATED BY '/'.


ENDFORM.                    " GET_DATA
*&---------------------------------------------------------------------*
*&      FORM  CLEAR_DATA
*&---------------------------------------------------------------------*
*       Initialise global data
*----------------------------------------------------------------------*
FORM clear_data .
  CLEAR:it_ekpo,
        wa_ekpo,
        wa_esll,
        wa_plant,
        v_company_name,
        v_pono,
        v_podate,
        v_departmnt,
        v_bedat,
        v_ebeln,
        v_frgke,
        v_banfn,
        v_bednr,
        v_badat,
        v_fval,
        v_fval1,
        v_menge,
        v_netpr,
        v_menge1,
        v_netwr,
        v_waers,
        v_text1,
        v_zterm,
        lv_reswk,
        v_flag,
        v1_kwert,
        v1_zdoc,
        v1_zpk1,
        v1_zpcf,
        v1_zfob,
        v2_kwert,
        v_email,
        v_buyertelfx,
        v_buyeremail,
        lv_airsea,
        lv_downtext,
        lv_ktokk,
        lv_ekgrp,
        lv_dollars,
        lv_cents,
        lv_ktext,
        lv_landx50,
        lv_bezei,
        lv_vtext,
        v_dept,
        lv_oth.


ENDFORM.                    " CLEAR_DATA
*&---------------------------------------------------------------------*
*&      FORM  PRINT_FORM
*&---------------------------------------------------------------------*
*       Print the PO Form
*----------------------------------------------------------------------*
FORM print_form .
  DATA: lv_fname           TYPE rs38l_fnam,
        lv_fname1          TYPE rs38l_fnam,                 "#EC NEEDED
        ls_output_options  TYPE ssfcompop,
        ls_output_options1 TYPE ssfcompop.                  "#EC NEEDED
* BOLT (Window-4, 2026-12-04): print with the Adobe form ZMMET_PO_SF_ADT.
* TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = ZMMET_PO_SF
* switches this program back to the Smart Form below (UT comparison, rollback).
  SELECT SINGLE low FROM tvarvc INTO @DATA(lv_sf_fallback) "BOLT
    WHERE name = 'ZAB_ADOBE_SF_FALLBACK' "BOLT
      AND type = 'S' "BOLT
      AND low  = 'ZMMET_PO_SF'. "BOLT
  IF sy-subrc <> 0. "BOLT
    DATA(lv_adobe_subrc) = 4. "BOLT
    PERFORM display_adobe_form CHANGING lv_adobe_subrc. "BOLT
*   ENTRY_NEU reads SY-SUBRC after PRINT_FORM: 0 = form output, as after the Smart Form call.
    sy-subrc = lv_adobe_subrc. "BOLT
    RETURN. "BOLT
  ENDIF. "BOLT
* BOLT end of change - the Smart Form call below is unchanged
*get smartform FM name
  CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
    EXPORTING
      formname           = 'ZMMET_PO_SF'
    IMPORTING
      fm_name            = lv_fname
    EXCEPTIONS
      no_form            = 1
      no_function_module = 2
      OTHERS             = 3.

  IF sy-subrc <> 0.
    MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
        WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
  ENDIF.
*call smartform
  CALL FUNCTION lv_fname
    EXPORTING
      output_options   = ls_output_options
      v_company_name   = v_company_name
      v_pono           = v_pono
      v_departmnt      = v_departmnt
      v_bedat          = v_bedat
      v_podate         = v_podate
      v_banfn          = v_banfn
      v_badat          = v_badat
      wa_plant         = wa_plant
      v_bsart          = v_bsart
      v_flag           = v_flag
      v_fval           = v_fval
      v_fval1          = v_fval1
      iv_rel_indicator = v_frgke
      wa_vend          = wa_vend
      v_bednr          = v_bednr
      v_zterm          = v_zterm
      v_text1          = v_text1
      v_ebeln          = v_ebeln
      lv_kwert         = lv_kwert
      lv_eindt         = lv_eindt
      lv_oth           = lv_oth
      lv_vtext         = lv_vtext
      v1_kwert         = v1_kwert
      v2_kwert         = v2_kwert
      gv_inco1         = gv_inco1
      gv_inco2         = gv_inco2
      v_waers          = v_waers
      v_netpr          = v_netpr
      v_netwr          = v_netwr
      v_lvalue         = v_lvalue
      lv_kwert1        = lv_kwert1
      v_email          = v_email
      wa_t005t         = wa_t005t
      v_buyertelfx     = v_buyertelfx
      v_buyeremail     = v_buyeremail
      v1_zdoc          = v1_zdoc
      v1_zfob          = v1_zfob
      v1_zpk1          = v1_zpk1
      lv_airsea        = lv_airsea
      lv_downtext      = lv_downtext
      lv_ktokk         = lv_ktokk
      lv_dollars       = lv_dollars
      lv_cents         = lv_cents
      lv_ktext         = lv_ktext
      lv_landx50       = lv_landx50
      lv_bezei         = lv_bezei
      lv_str3          = lv_str3
      lv_str6          = lv_str6
      lv_lifnr         = v_lifnr
      lv_reswk         = lv_reswk
      v_buyertele      = v_buyertele
      g_ername         = g_ername
      v_kwert          = v_kwert
**SOC by Kalyan on 06.10.2026
      v_potext         = lv_potext
**EOC by Kalyan on 06.10.2026
    TABLES
      it_ekpo          = it_ekpo
      it_esll          = it_esll
      it_eban          = it_eban
    EXCEPTIONS
      formatting_error = 1
      internal_error   = 2
      send_error       = 3
      user_canceled    = 4
      OTHERS           = 5.
  IF sy-subrc <> 0.
* Implement suitable error handling here
  ENDIF.


ENDFORM.                    " PRINT_FORM
*&---------------------------------------------------------------------*
*&      Form  LETTER_CHANGE
*&---------------------------------------------------------------------*
*       Text conversions
*----------------------------------------------------------------------*
FORM letter_change .
*convert text
** Replaced by Zubin on 28.03.2022 - P1 remediation
  CALL FUNCTION 'ZABF_ISP_CONVERT_FRSTCHAR_TOUP'    " 'ISP_CONVERT_FIRSTCHARS_TOUPPER'    "#EC CI_USAGE_OK[2469385]
    EXPORTING
      input_string  = lv_vtext
      separators    = ' -.,;:'
    IMPORTING
      output_string = lv_vtext.

ENDFORM.                    " LETTER_CHANGE

*&---------------------------------------------------------------------*
*&      Form  DISPLAY_ADOBE_FORM - BOLT (Window-4, 2026-12-04)
*&---------------------------------------------------------------------*
* Prints the purchase order with the Adobe form ZMMET_PO_SF_ADT, with the same data
* as the Smart Form call in PRINT_FORM. The print dialog appears as before (no
* output options are passed). CV_SUBRC = 0 when the form was output, as the Smart
* Form call returned SY-SUBRC = 0, so ENTRY_NEU clears RETURN_CODE as before;
* cancelled dialog or an output error: CV_SUBRC <> 0, nothing is reported as done.
*----------------------------------------------------------------------*
FORM display_adobe_form CHANGING cv_subrc TYPE sy-subrc. "BOLT

  DATA ls_outputparams TYPE sfpoutputparams. "BOLT
  DATA ls_docparams    TYPE sfpdocparams. "BOLT
  DATA lv_fm_name      TYPE funcname. "BOLT
  DATA lv_form_subrc   TYPE sy-subrc. "BOLT

  cv_subrc = 4. "BOLT
  CALL FUNCTION 'FP_JOB_OPEN' "BOLT
    CHANGING "BOLT
      ie_outputparams = ls_outputparams "BOLT
    EXCEPTIONS "BOLT
      cancel          = 1 "BOLT
      usage_error     = 2 "BOLT
      system_error    = 3 "BOLT
      internal_error  = 4 "BOLT
      OTHERS          = 5. "BOLT
  IF sy-subrc <> 0. "BOLT
    RETURN.   " print dialog cancelled or no output device: nothing printed "BOLT
  ENDIF. "BOLT

  TRY. "BOLT
      CALL FUNCTION 'FP_FUNCTION_MODULE_NAME' "BOLT
        EXPORTING "BOLT
          i_name     = 'ZMMET_PO_SF_ADT' "BOLT
        IMPORTING "BOLT
          e_funcname = lv_fm_name. "BOLT
    CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_fp_error). "BOLT
      MESSAGE lo_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'. "BOLT
      CALL FUNCTION 'FP_JOB_CLOSE' "BOLT
        EXCEPTIONS "BOLT
          OTHERS = 1. "BOLT
      RETURN. "BOLT
  ENDTRY. "BOLT

  ls_docparams-langu = sy-langu. "BOLT
  CALL FUNCTION lv_fm_name "BOLT
    EXPORTING "BOLT
      /1bcdwb/docparams = ls_docparams "BOLT
      v_company_name    = v_company_name "BOLT
      v_pono            = v_pono "BOLT
      v_departmnt       = v_departmnt "BOLT
      v_bedat           = v_bedat "BOLT
      v_podate          = v_podate "BOLT
      v_banfn           = v_banfn "BOLT
      v_badat           = v_badat "BOLT
      wa_plant          = wa_plant "BOLT
      v_bsart           = v_bsart "BOLT
      v_flag            = v_flag "BOLT
      v_fval            = v_fval "BOLT
      v_fval1           = v_fval1 "BOLT
      iv_rel_indicator  = v_frgke "BOLT
      wa_vend           = wa_vend "BOLT
      v_bednr           = v_bednr "BOLT
      v_zterm           = v_zterm "BOLT
      v_text1           = v_text1 "BOLT
      v_ebeln           = v_ebeln "BOLT
      lv_kwert          = lv_kwert "BOLT
      lv_eindt          = lv_eindt "BOLT
      lv_oth            = lv_oth "BOLT
      lv_vtext          = lv_vtext "BOLT
      v1_kwert          = v1_kwert "BOLT
      v2_kwert          = v2_kwert "BOLT
      gv_inco1          = gv_inco1 "BOLT
      gv_inco2          = gv_inco2 "BOLT
      v_waers           = v_waers "BOLT
      v_netpr           = v_netpr "BOLT
      v_netwr           = v_netwr "BOLT
      v_lvalue          = v_lvalue "BOLT
      lv_kwert1         = lv_kwert1 "BOLT
      v_email           = v_email "BOLT
      wa_t005t          = wa_t005t "BOLT
      v_buyertelfx      = v_buyertelfx "BOLT
      v_buyeremail      = v_buyeremail "BOLT
      v1_zdoc           = v1_zdoc "BOLT
      v1_zfob           = v1_zfob "BOLT
      v1_zpk1           = v1_zpk1 "BOLT
      lv_airsea         = lv_airsea "BOLT
      lv_downtext       = lv_downtext "BOLT
      lv_ktokk          = lv_ktokk "BOLT
      lv_dollars        = lv_dollars "BOLT
      lv_cents          = lv_cents "BOLT
      lv_ktext          = lv_ktext "BOLT
      lv_landx50        = lv_landx50 "BOLT
      lv_bezei          = lv_bezei "BOLT
      lv_str3           = lv_str3 "BOLT
      lv_str6           = lv_str6 "BOLT
      lv_lifnr          = v_lifnr "BOLT
      lv_reswk          = lv_reswk "BOLT
      v_buyertele       = v_buyertele "BOLT
      g_ername          = g_ername "BOLT
      v_kwert           = v_kwert "BOLT
      v_potext          = lv_potext "BOLT
    TABLES "BOLT
      it_ekpo           = it_ekpo "BOLT
      it_esll           = it_esll "BOLT
      it_eban           = it_eban "BOLT
    EXCEPTIONS "BOLT
      usage_error       = 1 "BOLT
      system_error      = 2 "BOLT
      internal_error    = 3 "BOLT
      OTHERS            = 4. "BOLT
  lv_form_subrc = sy-subrc. "BOLT
  IF lv_form_subrc <> 0. "BOLT
    MESSAGE |Adobe form ZMMET_PO_SF_ADT: output error { lv_form_subrc }| TYPE 'S' DISPLAY LIKE 'E'. "BOLT
  ENDIF. "BOLT

  CALL FUNCTION 'FP_JOB_CLOSE' "BOLT
    EXCEPTIONS "BOLT
      usage_error    = 1 "BOLT
      system_error   = 2 "BOLT
      internal_error = 3 "BOLT
      OTHERS         = 4. "BOLT
  IF sy-subrc = 0 AND lv_form_subrc = 0. "BOLT
    cv_subrc = 0. "BOLT
  ENDIF. "BOLT

ENDFORM.                    " DISPLAY_ADOBE_FORM "BOLT
