*&---------------------------------------------------------------------*
*& Report ZJ_INVOICE1
*&---------------------------------------------------------------------*
*&
*&---------------------------------------------------------------------*
REPORT zj_invoice1.

TABLES : nast.

PARAMETERS: p_bill TYPE vbrk-vbeln.

INITIALIZATION.

* DATA DECLRATIONS FOR SALES DOCUMENT: HEADER DATA
  DATA:v_vbeln      TYPE vbak-vbeln,             " SALES DOCUMENT
       v_kunnr      TYPE vbak-kunnr,               "SOLD-TO PARTY
       p_vbeln      TYPE vbak-vbeln,               "PARENT SO
       v_erdat      TYPE vbak-erdat,               "Date on Which Record Was Created

* ----DATA DECLRATIONS FOR  BILLING DOCUMENT: HEADER DATA---

       v1_vbeln     TYPE vbrk-vbeln,             "  BILLING DOCUMENT
       v1_fkdat     TYPE vbrk-fkdat,           "BILLING DATE FOR BILLING INDEX AND PRINTOUT
       v1_fkart     TYPE vbrk-fkart,               " BILLING TYPE
       v1_knumv     TYPE vbrk-knumv,                "DOC.CONDITION
       v1_waerk     TYPE vbrk-waerk,             " Doc Currency      " ADDED BY Prasad.
       v1_vkorg     TYPE vbrk-vkorg,             " Sales Org.

* ----DATA DECLRATIONS FOR ADDRESS DETAILES

       c_name1      TYPE name1_gp,                 "NAME
       c_ort01      TYPE ort01_gp,                 "CITY
       c_land1      TYPE land1_gp,                 "COUNTRY KEY
       c_stras      TYPE stras_gp,                 "HOUSE NO AND STREET
       c_pstlz      TYPE kna1-pstlz,               "POSTAL CODE

* ---DESCRIPTION FOR DESTINATION

       v4_spras     TYPE spras,                    "LANUAGE
       v4_bland     TYPE regio,                      "REGION
       v4_bezei     TYPE bezei20,                  "DESCRIPTION

       is_likp      TYPE likp,
       is_transport TYPE ysdtrasdetails,

*---- INTERNAL TABLE AND WORK AREA DECLRATION FOR THE BILLING ITEM

       it_vbrp      TYPE TABLE OF vbrp.
  "WA_VBRP TYPE VBRP.

  TYPES:BEGIN OF ty_konv,
          knumv TYPE konv-knumv,
          kposn TYPE konv-kposn,
          krech TYPE konv-krech,
          kbetr TYPE konv-kbetr,
        END OF ty_konv.
  DATA:ls_konv   TYPE ty_konv,
       lt_konv   TYPE TABLE OF ty_konv,

       lt_tvaut  TYPE TABLE OF tvaut,
       ls_tvaut  LIKE LINE OF lt_tvaut,

       v2_vbeln  TYPE vbrp-vbeln,
       v_werks   TYPE werks_d,
       v2_fkimg  TYPE vbrp-fkimg,
       v2_kzwi5  TYPE vbrp-kzwi5,
       v2_kzwi4  TYPE vbrp-kzwi4,
       v2_price  TYPE wrbtr,
       v2_werks  TYPE vbrp-werks,
*      V2_PRICE1 TYPE WRBTR,
       v3_regio  TYPE kna1-regio,
       v2_name1  TYPE name1,
       v2_aubel  TYPE vbrp-aubel,
       v2_vgbel  TYPE vbrp-vgbel,
       v_total1  TYPE kzwi5,
       v_total   TYPE kzwi5,
       v_vat     TYPE kzwi3,
       v_spell1  TYPE spell,
*      V_FKIMG TYPE PC207-BETRG,
*      V_WORDS(300) TYPE C,
       v_words   TYPE string,
       lv_kunnr  TYPE kunnr,
       v_flag    TYPE char1 VALUE ' ',
       v_augru   TYPE augru,
       v2_bezei  TYPE bezei40,
*      V_NETWR TYPE I,
       lv_unit   TYPE meins,
       landx50   TYPE landx50,
       lv_kbetr  TYPE konv-kbetr,
       ls_spell  TYPE spell,
       lv_percen TYPE konv-kbetr.                " Percentage calcuation.

  DATA:
    "v_subcharge TYPE vbrk-netwr,
    v_subcharge1 TYPE vbrk-netwr,
    v_subcharge2 TYPE vbrk-netwr,
    v_discount1  TYPE konv-kwert,
    v_discount2  TYPE konv-kwert,

    v_zvt2       TYPE konv-kwert,
    v_zvat       TYPE  konv-kwert.



*added by Babu Zachariah DCDK918054
  TYPES : BEGIN OF ts_setleaf,
            setname TYPE setnamenew,
            valfrom TYPE setvalmin,
          END OF ts_setleaf.
  DATA : lt_setleaf    TYPE STANDARD TABLE OF ts_setleaf,
         ls_setleaf    TYPE ts_setleaf,
         gv_amt_word   TYPE string,
         lv_land1      TYPE land1,
         ls_ycurrdenom TYPE ycurrdenom.
*end of addition by Babu Zachairah DCDK918054

*&---------------------------------------------------------------------*
*&      FORM  ENTRY
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*      -->RETURN_CODE  TEXT
*      -->US_SCREEN    TEXT
*----------------------------------------------------------------------*
FORM entry  USING return_code TYPE sy-subrc us_screen TYPE c. "#EC

*** Added by Zubin on 02.06.20 (To bypass spool generation during replication through Haneya)
  IF sy-cprog CP '/VSHANEYA*'.
    EXIT.
  ENDIF.

*  IF nast-objky IS NOT INITIAL.
*
*    PERFORM clear_data.
*    PERFORM get_data.
*    PERFORM print_data.
*
*    IF sy-subrc = 0.
*      CLEAR return_code.
*    ENDIF.
*
*  ENDIF.
ENDFORM.                    "ENTRY

*&---------------------------------------------------------------------*
*&      FORM  GET_DATA
*&---------------------------------------------------------------------*
*       TEXT
START-OF-SELECTION.
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*

  PERFORM clear_data.
  PERFORM get_data.
  PERFORM print_data.

FORM get_data .
*  DATA:LV_VBELN TYPE VBAP-VBELN.

  v1_vbeln  = p_bill.      "nast-objky.

* -------------FETCHING THE HEADET DATA FROM VBRK TABLE-----------------

  SELECT SINGLE vbeln fkdat fkart vkorg knumv waerk FROM vbrk INTO (v1_vbeln, v1_fkdat,v1_fkart , v1_vkorg , v1_knumv ,v1_waerk) WHERE vbeln = v1_vbeln.

* -------------FETCHING THE ITEM DATA FROM VBRP TABLE-----------------.

  DATA : lt_vbrp_temp LIKE it_vbrp,
         ls_vbrp_temp LIKE LINE OF lt_vbrp_temp.
  FIELD-SYMBOLS : <fs_vbrp> LIKE LINE OF lt_vbrp_temp.

  SELECT *  FROM vbrp INTO CORRESPONDING FIELDS OF TABLE it_vbrp
                                    WHERE vbeln = v1_vbeln.

*--------------FETCHING THE VAT % FROM KONV TABLE____________*
  CLEAR lv_percen.                                                             " Added by karthikeyan s for fetching vat% from Anurag metha - 08.07.2013
*-Begin of HANA Adaptation
*---Old
*  SELECT SINGLE KBETR FROM KONV INTO LV_PERCEN WHERE KNUMV = V1_KNUMV
*                                                AND  KSCHL = 'ZVT1'.
*---New
  SELECT kbetr UP TO 1 ROWS FROM v_konv INTO @lv_percen WHERE knumv = @v1_knumv
                                                  AND  kschl = 'ZVT1'.
  ENDSELECT.
*-End of HANA Adaptation

  IF lv_percen IS NOT INITIAL.
    lv_percen = ( lv_percen / 10 ).
  ENDIF.

*--------------FETCHING THE FREIGHT CHARGES FROM KONV TABLE____________*

*-Begin of HANA Adaptation
*---Old
*  SELECT KNUMV KPOSN KRECH KBETR FROM KONV INTO TABLE LT_KONV  WHERE KNUMV = V1_KNUMV
*                                              AND KRECH = 'D'.
*---New
  SELECT knumv, kposn, krech, kbetr FROM v_konv INTO TABLE @lt_konv  WHERE knumv = @v1_knumv
                                              AND krech = 'D'.
  SORT it_vbrp BY vbeln posnr.
*-End of HANA Adaptation

  CLEAR v2_fkimg.

  LOOP AT  it_vbrp ASSIGNING <fs_vbrp>.

    READ TABLE lt_konv INTO ls_konv WITH KEY kposn = <fs_vbrp>-posnr.

*********************************************
*aham commented out the line below 17.02.2017
**************************************************
    " MOVE:ls_konv-kbetr TO lv_kbetr.
    AT NEW vbeln.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = <fs_vbrp>-posnr
        IMPORTING
          output = ls_vbrp_temp-posnr.

      MOVE : <fs_vbrp>-matnr TO ls_vbrp_temp-matnr,
             <fs_vbrp>-arktx TO ls_vbrp_temp-arktx,
             <fs_vbrp>-meins TO ls_vbrp_temp-meins,
             <fs_vbrp>-netwr TO ls_vbrp_temp-netwr,
             <fs_vbrp>-aubel TO ls_vbrp_temp-aubel,
             <fs_vbrp>-erdat TO ls_vbrp_temp-erdat,
             <fs_vbrp>-augru_auft TO ls_vbrp_temp-augru_auft.

    ENDAT.
    MOVE: ls_vbrp_temp-augru_auft TO v_augru.

    CASE <fs_vbrp>-meins.
      WHEN 'EA'.
        lv_unit = 'EA'.

      WHEN 'TO'.
        lv_unit = 'TO'.
      WHEN 'NO'.
        lv_unit = 'NO'.
      WHEN OTHERS.
        lv_unit = <fs_vbrp>-meins.
    ENDCASE.

    ADD <fs_vbrp>-fkimg TO v2_fkimg  .
    ADD <fs_vbrp>-kzwi5 TO v2_kzwi5 .
    ADD <fs_vbrp>-kzwi4 TO v2_kzwi4 .
    ADD <fs_vbrp>-kzwi3 TO v_vat .
    ADD <fs_vbrp>-fkimg TO ls_vbrp_temp-fkimg.
    ADD <fs_vbrp>-kzwi4 TO ls_vbrp_temp-kzwi4.
*  break developer.
*
    IF NOT v2_kzwi4 IS INITIAL.
*************************
*aham edited, commented out the line below and added line 249 17.02.2017***
      "V2_PRICE1 = V2_PRICE1 + ( V2_KZWI4 / V2_FKIMG ).
      lv_kbetr = lv_kbetr + ( v2_kzwi4 / v2_fkimg ).
    ENDIF.

*-Begin of HANA Adaptation
*---Old
*    SELECT SINGLE vbeln werks vgbel aubel FROM vbrp INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
*                                                                       WHERE vbeln = v1_vbeln.
*---New
    SELECT vbeln werks vgbel aubel FROM vbrp UP TO 1 ROWS
                                   INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
                                  WHERE vbeln = v1_vbeln
                                  ORDER BY PRIMARY KEY.
    ENDSELECT.
*-End of HANA Adaptation

    SELECT SINGLE vbeln erdat kunnr ihrez FROM vbak
      INTO (v_vbeln ,v_erdat, v_kunnr, p_vbeln) WHERE vbeln = v2_aubel  .
*************************added by abap2 **************************

***********************Uwem Changes********************************************
*    SELECT SINGLE netwr FROM yrlb_invoice_tab INTO v_subcharge
*      WHERE matnr = ls_vbrp_temp-matnr.
*       and  werks = ls_vbrp_temp-werks.

    IF v1_vkorg EQ '1000'.
*      v_subcharge1 = ( v_subcharge / 105 ) * 100 * v2_fkimg .
*      v_subcharge2 = ( v_subcharge1 / v2_fkimg ).


*-Begin of HANA Adaptation
*---Old
*          SELECT SINGLE KWERT FROM KONV INTO V_SUBCHARGE1 WHERE KNUMV = V1_KNUMV
*                                                    AND  KSCHL = 'ZSRG'.
*---New
      SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_subcharge1 WHERE knumv = @v1_knumv
                                                AND  kschl = 'ZSRG'.
      ENDSELECT.
*-End of HANA Adaptation

      v_subcharge2 = ( v_subcharge1 / v2_fkimg ) * -1.

*-Begin of HANA Adaptation
*---Old
*            SELECT SINGLE KWERT FROM KONV INTO V_DISCOUNT1 WHERE KNUMV = V1_KNUMV
*                                                      AND  KSCHL = 'ZDIS'.
*---New
      SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_discount1 WHERE knumv = @v1_knumv
                                                AND  kschl = 'ZDIS'.
      ENDSELECT.
*-End of HANA Adaptation

      v_discount2 =  ( v_discount1 / v2_fkimg ) * -1.

    ENDIF.
***********************End of Uwem Changes****************************************
********************* end of changes********************************

*****************************aham changes********************************************

*-Begin of HANA Adaptation
*---Old
*    SELECT SINGLE KWERT FROM KONV INTO V_ZVT2 WHERE KNUMV = V1_KNUMV
*                                          AND  KSCHL = 'ZVT2'.
*---New
    SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_zvt2 WHERE knumv = @v1_knumv
                                          AND  kschl = 'ZVT2'.
    ENDSELECT.
*-End of HANA Adaptation

    v_zvt2 = v_zvt2 * -1.

    v_vat = v_vat + v_zvt2.

*          SELECT SINGLE kwert FROM konv INTO v_zvat WHERE knumv = v1_knumv
*                                                AND  kschl = 'ZVAT'.
*************************aham changes ends here***************************************

    AT END OF vbeln.
      v_total1 = v_total1 + v2_kzwi5 + v_vat + v2_kzwi4 .


      IF NOT v2_kzwi5 IS INITIAL.
        IF v1_vkorg = '1000' AND v_erdat GT '20140227'.
          v2_kzwi5 = v2_kzwi5 - v_subcharge1 - v_discount1.
          v2_price = v2_price + ( v2_kzwi5 / v2_fkimg ). "#EC CI_FLDEXT_OK[2610650]
        ELSE.
          v2_price = v2_price + ( v2_kzwi5 / v2_fkimg ). "#EC CI_FLDEXT_OK[2610650]
        ENDIF.
      ENDIF.


      MOVE : v2_kzwi5 TO ls_vbrp_temp-kzwi5.
      " Add document No for Header Amount Calculation in the form
      " added uder TR DCDK944922
      ls_vbrp_temp-vbeln = <fs_vbrp>-vbeln.
      APPEND ls_vbrp_temp TO lt_vbrp_temp.
    ENDAT.
  ENDLOOP.

  IF lt_vbrp_temp[] IS NOT INITIAL.
    CLEAR : it_vbrp[].
    it_vbrp[] = lt_vbrp_temp[].
  ENDIF.

*  CLEAR:WA_VBRP.

*  SELECT SINGLE vbeln werks vgbel aubel FROM vbrp INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
*                                                                     WHERE vbeln = v1_vbeln.

*  SELECT SINGLE vbeln kunnr ihrez FROM vbak INTO (v_vbeln ,v_kunnr, p_vbeln) WHERE vbeln = v2_aubel  .

  SELECT SINGLE * FROM likp INTO is_likp WHERE vbeln = v2_vgbel.

  SELECT SINGLE name1 ort01 land1 stras pstlz FROM kna1 INTO
                                      (c_name1, c_ort01,c_land1,c_stras,c_pstlz) WHERE kunnr = v_kunnr.

  SELECT SINGLE landx50 FROM t005t INTO landx50 WHERE spras = 'EN'
                                                  AND land1 = c_land1.
  SELECT SINGLE regio FROM kna1 INTO v3_regio WHERE kunnr = is_likp-kunnr.

  SELECT SINGLE werks name1 kunnr FROM t001w INTO (v_werks,v2_name1, lv_kunnr)
                                                           WHERE werks = v2_werks.

  IF sy-subrc EQ 0.
    SELECT SINGLE name1  FROM kna1 INTO v2_name1 WHERE kunnr = lv_kunnr.
  ENDIF.

  SELECT SINGLE trans_name truck_no driver FROM likp INTO is_transport
                                                        WHERE vbeln = is_likp-vbeln.

  SELECT SINGLE spras bland bezei FROM t005u INTO (v4_spras, v4_bland, v4_bezei)
                                                   WHERE  bland = v3_regio
                                                   AND  land1 = c_land1
                                                   AND spras = 'EN'.

  SELECT  * FROM tvaut INTO  TABLE lt_tvaut  WHERE spras = 'EN'
                                              AND augru =  v_augru.

  READ TABLE lt_tvaut INTO ls_tvaut WITH KEY augru = v_augru.
  MOVE ls_tvaut-bezei TO v2_bezei.

*  V_FKIMG = V2_FKIMG.
*  CALL FUNCTION 'SPELL_AMOUNT'
*   EXPORTING
*     amount          = v2_fkimg
**     CURRENCY        = ' '
**     FILLER          = ' '
*     language        = sy-langu
*   IMPORTING
*     in_words        = v_words
**   EXCEPTIONS
**     NOT_FOUND       = 1
**     TOO_LARGE       = 2
**     OTHERS          = 3
*            .
*  IF sy-subrc <> 0.
** Implement suitable error handling here
*  ENDIF.

  CALL FUNCTION 'YAMNTTOWORDS'
    EXPORTING
      iv_dec_fig     = v2_fkimg
      iv_parent_uom  = lv_unit
    IMPORTING
      ev_dec_to_wrds = v_words.


*
*  CALL FUNCTION 'HR_IN_CHG_INR_WRDS'
*    EXPORTING
*      AMT_IN_NUM   = V_FKIMG
*    IMPORTING
*      AMT_IN_WORDS = V_WORDS.

*  REPLACE ALL OCCURRENCES OF 'RUPEES' IN V_WORDS WITH SPACE.
*  REPLACE ALL OCCURRENCES OF 'Rupees' IN V_WORDS WITH SPACE.
*  CONDENSE V_WORDS.


ENDFORM.                    " GET_DATA

*&---------------------------------------------------------------------*
*&      FORM  CLEAR_DATA
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*
FORM clear_data .
  CLEAR: v_vbeln,
        v_kunnr ,
        v_vbeln,
        v1_fkdat,
        v1_fkart ,
        v1_vbeln ,
        c_name1 ,
        c_ort01,
        c_land1,
        c_stras ,
        c_pstlz ,
        landx50,
        v4_bezei ,
        v_total1 ,
        v_total ,
        v_vat ,
        v_spell1,
        v_words,
        v2_price,
*        V2_PRICE1,
        v2_name1,
        v2_vgbel,
        is_likp,
        v_total1,
        v2_kzwi5,
        v_vat,
        v2_kzwi4,
        lv_kbetr,
        v1_waerk.


  REFRESH: it_vbrp.

ENDFORM.                    " CLEAR_DATA

*&---------------------------------------------------------------------*
*&      FORM  PRINT_DATA
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*
FORM print_data .
  v_total = v_total1 + v_vat.
  CALL FUNCTION 'SPELL_AMOUNT'
    EXPORTING
      amount    = v_total1
      currency  = 'INR'
      filler    = ' '
      language  = sy-langu
    IMPORTING
      in_words  = v_spell1
    EXCEPTIONS
      not_found = 1
      too_large = 2
      OTHERS    = 3.
  IF sy-subrc <> 0.
    MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
            WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
  ENDIF.


  DATA: lv_fname TYPE rs38l_fnam.

  IF v1_fkart = 'ZF2'.
    v_flag = 'X'.
  ELSEIF v1_fkart = 'ZF8'.
    v_flag = 'X'.
  ENDIF.


*added by Babu Zachariah DCDK918418
*Validation for Surcharge Display in country level.
*For Zambia not requred Surcharge display. For Surcharge vlaidation maintained Setleaf ZSD_COUNTRY_VALID for
*country maintenance. If counry maintained on Setleaf Surcharge will not display for that country.
* Amount in words logic changes base on currecy format

  CLEAR ls_ycurrdenom.
  SELECT setname valfrom FROM setleaf INTO TABLE lt_setleaf
          WHERE setclass = '0000' AND
                setname = 'ZSD_COUNTRY_VALID'.
  IF sy-subrc = 0.
    SELECT SINGLE land1 FROM t001w INTO lv_land1 WHERE werks = v_werks.
    IF sy-subrc = 0.
      READ TABLE lt_setleaf INTO ls_setleaf WITH KEY valfrom = lv_land1."c_land1.
    ENDIF.
    IF sy-subrc = 0.
      CLEAR : v_erdat.
      SELECT SINGLE * FROM ycurrdenom INTO ls_ycurrdenom WHERE curr = v1_waerk.
      CONCATENATE 'AMOUNT IN WORDS :'(a01) v_spell1-word ls_ycurrdenom-word1 'and'
      v_spell1-decword ls_ycurrdenom-word2 'ONLY' INTO gv_amt_word SEPARATED BY space.
    ELSE.
      gv_amt_word = v_spell1-word.

    ENDIF.
  ENDIF.

*end of addition by Babu Zachriah DCDK918418

  IF v_flag = 'X'.

    DATA: i_otf       TYPE itcoo OCCURS 0 WITH HEADER LINE,
          i_tline     TYPE TABLE OF tline WITH HEADER LINE,
          i_receivers TYPE TABLE OF somlreci1 WITH HEADER LINE,
          i_record    LIKE solisti1 OCCURS 0 WITH HEADER LINE,
* Objects to send mail.
          i_objpack   LIKE sopcklsti1 OCCURS 0 WITH HEADER LINE,
          i_objtxt    LIKE solisti1 OCCURS 0 WITH HEADER LINE,
          i_objbin    LIKE solisti1 OCCURS 0 WITH HEADER LINE,
          i_reclist   LIKE somlreci1 OCCURS 0 WITH HEADER LINE,
* Work Area declarations
          wa_objhead  TYPE soli_tab,
          w_ctrlop    TYPE ssfctrlop,
          w_compop    TYPE ssfcompop,
          w_return    TYPE ssfcrescl,
          wa_doc_chng TYPE sodocchgi1,
          w_data      TYPE sodocchgi1,
          wa_buffer   TYPE string, "To convert from 132 to 255
* Variables declarations
          v_form_name TYPE rs38l_fnam,
          v_len_in    LIKE sood-objlen,
          v_len_out   LIKE sood-objlen,
          v_len_outn  TYPE i,
          v_lines_txt TYPE i,
          v_lines_bin TYPE i.

    CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
      EXPORTING
        formname           = 'YLB_BIL_INVOICE'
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

    w_ctrlop-getotf = 'X'.
    w_ctrlop-no_dialog = 'X'.
    w_compop-tdnoprev = 'X'.

    CALL FUNCTION lv_fname
      EXPORTING
        control_parameters = w_ctrlop
        output_options     = w_compop
        user_settings      = 'X'
        v_kunnr            = v_kunnr
        v_vbeln            = v_vbeln
        v1_fkdat           = v1_fkdat
        v1_fkart           = v1_fkart
        v1_vbeln           = v1_vbeln
        v1_waerk           = v1_waerk
        c_name1            = c_name1
        c_ort01            = c_ort01
        c_land1            = c_land1
        c_stras            = c_stras
        c_pstlz            = c_pstlz
        v4_bezei           = v4_bezei
        v_total1           = v_total1
        v_total            = v_total
        v_vat              = v_vat
        v_spell1           = v_spell1
        v_words            = v_words
        v2_price           = v2_price
        v2_price1          = lv_kbetr                         "V2_PRICE1
        v2_name1           = v2_name1
        v2_vgbel           = v2_vgbel
        is_likp            = is_likp
        is_transport       = is_transport
        iv_unit            = lv_unit
        iv_parent_so       = p_vbeln
        lv_percen          = lv_percen
        v_subcharge1       = v_subcharge1
        v_subcharge2       = v_subcharge2
        v_erdat            = v_erdat
        gv_amt_word        = gv_amt_word
        v_discount1        = v_discount1
        v_discount2        = v_discount2
      IMPORTING
        job_output_info    = w_return
      TABLES
        it_vbrp            = it_vbrp
      EXCEPTIONS
        formatting_error   = 1
        internal_error     = 2
        send_error         = 3
        user_canceled      = 4
        OTHERS             = 5.

    IF sy-subrc <> 0.
      MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
              WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
    ENDIF.

    i_otf[] = w_return-otfdata[].
    CALL FUNCTION 'CONVERT_OTF'
      EXPORTING
        format                = 'PDF'
        max_linewidth         = 132
      IMPORTING
        bin_filesize          = v_len_in
      TABLES
        otf                   = i_otf
        lines                 = i_tline
      EXCEPTIONS
        err_max_linewidth     = 1
        err_format            = 2
        err_conv_not_possible = 3
        OTHERS                = 4.
    IF sy-subrc = 0.

    ENDIF.

    LOOP AT i_tline.
      TRANSLATE i_tline USING '~'.
      CONCATENATE wa_buffer i_tline INTO wa_buffer.
    ENDLOOP.
    TRANSLATE wa_buffer USING '~'.
    DO.
      i_record = wa_buffer.
      APPEND i_record.
      SHIFT wa_buffer LEFT BY 255 PLACES.
      IF wa_buffer IS INITIAL.
        EXIT.
      ENDIF.
    ENDDO.
* Attachment
    REFRESH: i_reclist,
    i_objtxt,
    i_objbin,
    i_objpack.
    CLEAR wa_objhead.
    i_objbin[] = i_record[].
* Create Message Body Title and Description
    i_objtxt = 'test with pdf-Attachment!'.
    APPEND i_objtxt.
    DESCRIBE TABLE i_objtxt LINES v_lines_txt.
    READ TABLE i_objtxt INDEX v_lines_txt.
    wa_doc_chng-obj_name = 'SMARTFORM'.
    wa_doc_chng-expiry_dat = sy-datum + 10.
    wa_doc_chng-obj_descr = 'SMARTFORM'.
    wa_doc_chng-sensitivty = 'F'.
    wa_doc_chng-doc_size = v_lines_txt * 255.
* Main Text
    CLEAR i_objpack-transf_bin.
    i_objpack-head_start = 1.
    i_objpack-head_num = 0.
    i_objpack-body_start = 1.
    i_objpack-body_num = v_lines_txt.
    i_objpack-doc_type = 'raw'.
    APPEND i_objpack.
* Attachment (pdf-Attachment)
    i_objpack-transf_bin = 'X'.
    i_objpack-head_start = 1.
    i_objpack-head_num = 0.
    i_objpack-body_start = 1.
    DESCRIBE TABLE i_objbin LINES v_lines_bin.
    READ TABLE i_objbin INDEX v_lines_bin.
    i_objpack-doc_size = v_lines_bin * 255 .
    i_objpack-body_num = v_lines_bin.
    i_objpack-doc_type = 'PDF'.
    i_objpack-obj_name = 'SMART'.
    i_objpack-obj_descr = 'TEST'.
    APPEND i_objpack.
    CLEAR i_reclist.
    i_reclist-receiver = 'test1@dangote.com'.
    i_reclist-rec_type = 'U'.
    APPEND i_reclist.
    CALL FUNCTION 'SO_NEW_DOCUMENT_ATT_SEND_API1'
      EXPORTING
        document_data              = wa_doc_chng
        put_in_outbox              = 'X'
        commit_work                = 'X'
      TABLES
        packing_list               = i_objpack
        object_header              = wa_objhead
        contents_bin               = i_objbin
        contents_txt               = i_objtxt
        receivers                  = i_reclist
      EXCEPTIONS
        too_many_receivers         = 1
        document_not_sent          = 2
        document_type_not_exist    = 3
        operation_no_authorization = 4
        parameter_error            = 5
        x_error                    = 6
        enqueue_error              = 7
        OTHERS                     = 8.
    IF sy-subrc = 0.
*      WRITE:/ 'Error WHEN Sending the File'.
*    ELSE.
      WRITE:/ 'Mail sent'.
    ENDIF.













  ENDIF.

  " Added
*  data : tot_netwr type I,
*         LV_TOTWORDS(100) TYPE C,
*         words type PC207-BETRG.

  " tot_NETWR = TOT_NETWR + v_NETWR.
*  V_WORDS = V_WORDS + tot_netwr.
*  words = v_words.
*  CALL FUNCTION 'SPELL_AMOUNT'
*     EXPORTING
*       AMOUNT          = tot_netwr
*       CURRENCY        = v1_waerk
**       FILLER          = ' '
*       LANGUAGE        = SY-LANGU
*     IMPORTING
*       IN_WORDS        = ls_spell "LV_TOTWORDS
*     EXCEPTIONS
*       NOT_FOUND       = 1
*       TOO_LARGE       = 2
*       OTHERS          = 3
*              .
*    IF SY-SUBRC <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*data : ls_ycurrdenom type ycurrdenom.
*clear ls_ycurrdenom.
*
*select single * from ycurrdenom into ls_ycurrdenom where CURR = v1_waerk.
*concatenate ls_spell-word ls_ycurrdenom-word1 'and' ls_spell-decword ls_ycurrdenom-word2 'ONLY' into LV_TOTWORDS separated by space.


  IF v1_fkart = 'ZL2'.
    v_flag = 'Y'.
  ELSEIF v1_fkart = 'ZG2'.
    v_flag = 'Y'.
  ENDIF.
  IF v_flag = 'Y'.
* BOLT (Window-5, 2026-12-02): YCREDITNOTEFORM_ADT instead of the Smart Form YCREDITNOTEFORM.
* TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = YCREDITNOTEFORM
* keeps the Smart Form call (ELSE branch, unchanged): UT comparison and rollback.
    SELECT SINGLE low FROM tvarvc INTO @DATA(lv_bolt_sf_fallback) "BOLT
      WHERE name = 'ZAB_ADOBE_SF_FALLBACK' "BOLT
        AND type = 'S' "BOLT
        AND low  = 'YCREDITNOTEFORM'. "BOLT
    IF sy-subrc <> 0. "BOLT
      DATA ls_bolt_outparams TYPE sfpoutputparams. "BOLT
      DATA ls_bolt_docparams TYPE sfpdocparams. "BOLT
      DATA lv_bolt_fm_name   TYPE funcname. "BOLT
* as the Smart Form call without output options: the print dialog appears
      CALL FUNCTION 'FP_JOB_OPEN' "BOLT
        CHANGING "BOLT
          ie_outputparams = ls_bolt_outparams "BOLT
        EXCEPTIONS "BOLT
          cancel          = 1 "BOLT
          usage_error     = 2 "BOLT
          system_error    = 3 "BOLT
          internal_error  = 4 "BOLT
          OTHERS          = 5. "BOLT
      IF sy-subrc = 0. "BOLT
        TRY. "BOLT
          CALL FUNCTION 'FP_FUNCTION_MODULE_NAME' "BOLT
            EXPORTING "BOLT
              i_name     = 'YCREDITNOTEFORM_ADT' "BOLT
            IMPORTING "BOLT
              e_funcname = lv_bolt_fm_name. "BOLT
          ls_bolt_docparams-langu = sy-langu. "BOLT
          CALL FUNCTION lv_bolt_fm_name "BOLT
            EXPORTING "BOLT
              /1bcdwb/docparams   = ls_bolt_docparams "BOLT
              c_name1             = c_name1 "BOLT
              c_ort01             = c_ort01 "BOLT
              landx50             = landx50 "BOLT
              c_stras             = c_stras "BOLT
              c_pstlz             = c_pstlz "BOLT
              v_flag              = v_flag "BOLT
              v1_fkart            = v1_fkart "BOLT
              v1_vbeln            = v1_vbeln "BOLT
              v2_bezei            = v2_bezei "BOLT
              v1_waerk            = v1_waerk "BOLT
            TABLES "BOLT
              it_vbrp             = it_vbrp "BOLT
            EXCEPTIONS "BOLT
              usage_error         = 1 "BOLT
              system_error        = 2 "BOLT
              internal_error      = 3 "BOLT
              OTHERS              = 4. "BOLT
          IF sy-subrc <> 0. "BOLT
            MESSAGE |YCREDITNOTEFORM_ADT: output error { sy-subrc }| TYPE 'S' DISPLAY LIKE 'E'. "BOLT
          ENDIF. "BOLT
          CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_bolt_fp_error). "BOLT
          MESSAGE lo_bolt_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'. "BOLT
        ENDTRY. "BOLT
        CALL FUNCTION 'FP_JOB_CLOSE' "BOLT
          EXCEPTIONS "BOLT
            OTHERS = 1. "BOLT
      ENDIF. "BOLT
    ELSE. "BOLT
    CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
      EXPORTING
        formname           = 'YCREDITNOTEFORM'
      IMPORTING
        fm_name            = lv_fname
      EXCEPTIONS
        no_form            = 1
        no_function_module = 2
        OTHERS             = 3.
    IF sy-subrc <> 0.
* IMPLEMENT SUITABLE ERROR HANDLING HERE
    ENDIF.

    CALL FUNCTION lv_fname
      EXPORTING
        c_name1  = c_name1
        c_ort01  = c_ort01
*       C_LAND1  = C_LAND1
        landx50  = landx50
        c_stras  = c_stras
        c_pstlz  = c_pstlz
        v_flag   = v_flag
        v1_fkart = v1_fkart
        v1_vbeln = v1_vbeln
        v2_bezei = v2_bezei
        v1_waerk = v1_waerk
      TABLES
        it_vbrp  = it_vbrp.
    ENDIF. "BOLT
* BOLT end of change
  ENDIF.

ENDFORM.                    " PRINT_DATA
